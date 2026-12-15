(function (global) {
  'use strict';

  var SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  var STARTING_CREDITS = 10;
  var MAX_ACTIVE_BOOKINGS = 3;
  var TWO_HOURS_MS = 2 * 60 * 60 * 1000;
  var SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  function getNow(opts) {
    return opts && typeof opts.now === 'number' ? opts.now : Date.now();
  }

  function getMember(state, memberId) {
    for (var i = 0; i < state.members.length; i++) {
      if (state.members[i].id === memberId) return state.members[i];
    }
    return null;
  }

  function getMemberLedger(state, memberId) {
    return state.ledger.filter(function (entry) {
      return entry.memberId === memberId;
    });
  }

  function getLedgerSum(state, memberId) {
    var sum = 0;
    for (var i = 0; i < state.ledger.length; i++) {
      if (state.ledger[i].memberId === memberId) {
        sum += state.ledger[i].amount;
      }
    }
    return sum;
  }

  function getMemberBalance(state, memberId) {
    return STARTING_CREDITS + getLedgerSum(state, memberId);
  }

  function getOfferById(state, offerId) {
    for (var i = 0; i < state.offers.length; i++) {
      if (state.offers[i].id === offerId) return state.offers[i];
    }
    return null;
  }

  function getSlotById(offer, slotId) {
    if (!offer || !Array.isArray(offer.slots)) return null;
    for (var i = 0; i < offer.slots.length; i++) {
      if (offer.slots[i].id === slotId) return offer.slots[i];
    }
    return null;
  }

  function getBookingById(state, bookingId) {
    for (var i = 0; i < state.bookings.length; i++) {
      if (state.bookings[i].id === bookingId) return state.bookings[i];
    }
    return null;
  }

  function getOpenSlots(offer, now) {
    var current = typeof now === 'number' ? now : Date.now();
    if (!offer || !Array.isArray(offer.slots)) return [];
    return offer.slots.filter(function (slot) {
      return slot.bookingId === null && slot.startTime > current;
    });
  }

  function getOfferAverageRating(offer) {
    if (!offer || !offer.ratingCount) return null;
    return Number((offer.ratingSum / offer.ratingCount).toFixed(1));
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function generateUniqueBookingId(state, now) {
    var d = new Date(now);
    var datePart =
      String(d.getFullYear()) + pad2(d.getMonth() + 1) + pad2(d.getDate());
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var existing = {};
    for (var i = 0; i < state.bookings.length; i++) {
      existing[state.bookings[i].id] = true;
    }

    for (var attempt = 0; attempt < 1000; attempt++) {
      var suffix = '';
      for (var j = 0; j < 4; j++) {
        suffix += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      var candidate = 'SS-' + datePart + '-' + suffix;
      if (!existing[candidate]) return candidate;
    }
    return 'SS-' + datePart + '-' + String(now).slice(-6);
  }

  function generateUniqueId(prefix, existingItems) {
    var existing = {};
    for (var i = 0; i < existingItems.length; i++) {
      existing[existingItems[i].id] = true;
    }
    var counter = existingItems.length + 1;
    while (existing[prefix + '-' + counter]) {
      counter++;
    }
    return (
      prefix +
      '-' +
      counter +
      '-' +
      Math.random().toString(36).slice(2, 6).toUpperCase()
    );
  }

  function setCurrentMember(state, memberId) {
    var member = getMember(state, memberId);
    if (!member) {
      return { ok: false, message: 'Selected member was not found.', data: null };
    }
    state.currentMemberId = member.id;
    return {
      ok: true,
      message: 'Switched to ' + member.name + '.',
      data: { member: member }
    };
  }

  function bookSlot(state, params, opts) {
    var now = getNow(opts);
    var learnerId = params && params.learnerId;
    var offerId = params && params.offerId;
    var slotId = params && params.slotId;

    var learner = getMember(state, learnerId);
    if (!learner) {
      return { ok: false, message: 'Learner account not found.', data: null };
    }

    var offer = getOfferById(state, offerId);
    if (!offer) {
      return { ok: false, message: 'Skill offer not found.', data: null };
    }

    var slot = getSlotById(offer, slotId);
    if (!slot) {
      return { ok: false, message: 'Time slot not found.', data: null };
    }

    // 1. Learner is the mentor of the offer
    if (offer.mentorId === learnerId) {
      return {
        ok: false,
        message: 'You cannot book your own offer.',
        data: null
      };
    }

    // 2. Slot is already taken or in the past
    if (slot.bookingId !== null || slot.startTime <= now) {
      return {
        ok: false,
        message: 'This slot is unavailable (already booked or in the past).',
        data: null
      };
    }

    // 3. Learner already has 3 active bookings (status Booked)
    var activeBookings = state.bookings.filter(function (b) {
      return b.learnerId === learnerId && b.status === 'Booked';
    });
    if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
      return {
        ok: false,
        message: 'Booking limit reached: you can have at most 3 active bookings.',
        data: null
      };
    }

    // 4. Time overlap with another Booked session of the same learner
    var startA = slot.startTime;
    var endA = startA + offer.durationMin * 60 * 1000;
    for (var i = 0; i < activeBookings.length; i++) {
      var existing = activeBookings[i];
      var existingOffer = getOfferById(state, existing.offerId);
      var existingSlot = getSlotById(existingOffer, existing.slotId);
      if (existingOffer && existingSlot) {
        var startB = existingSlot.startTime;
        var endB = startB + existingOffer.durationMin * 60 * 1000;
        if (startA < endB && startB < endA) {
          return {
            ok: false,
            message: 'You already have a session that overlaps this time.',
            data: null
          };
        }
      }
    }

    // 5. Balance < cost
    var balance = getMemberBalance(state, learnerId);
    if (balance < offer.cost) {
      return {
        ok: false,
        message:
          'Not enough credits. You need ' +
          offer.cost +
          ', you have ' +
          balance +
          '.',
        data: null
      };
    }

    // All checks pass: deduct credits immediately via ledger, take slot, create booking
    var bookingId = generateUniqueBookingId(state, now);
    var ledgerEntry = {
      id: generateUniqueId('led', state.ledger),
      memberId: learnerId,
      type: 'booking',
      amount: -offer.cost,
      date: now,
      bookingId: bookingId,
      offerTitle: offer.title
    };

    var booking = {
      id: bookingId,
      offerId: offer.id,
      slotId: slot.id,
      learnerId: learnerId,
      mentorId: offer.mentorId,
      cost: offer.cost,
      status: 'Booked',
      createdAt: now,
      completedAt: null,
      cancelledAt: null,
      refundAmount: null,
      rating: null
    };

    slot.bookingId = bookingId;
    state.ledger.push(ledgerEntry);
    state.bookings.push(booking);

    var newBalance = getMemberBalance(state, learnerId);
    return {
      ok: true,
      message: 'Session booked! Booking ID: ' + bookingId,
      data: {
        booking: booking,
        offer: offer,
        slot: slot,
        ledgerEntry: ledgerEntry,
        newBalance: newBalance
      }
    };
  }

  function previewCancelRefund(state, params, opts) {
    var now = getNow(opts);
    var memberId = params && params.memberId;
    var bookingId = params && params.bookingId;
    var booking = getBookingById(state, bookingId);

    if (!booking) {
      return { ok: false, message: 'Booking not found.', data: null };
    }
    if (booking.learnerId !== memberId) {
      return {
        ok: false,
        message: 'Only the learner who booked this session can cancel it.',
        data: null
      };
    }
    if (booking.status === 'Completed') {
      return {
        ok: false,
        message: 'Completed sessions cannot be cancelled.',
        data: null
      };
    }
    if (booking.status === 'Cancelled') {
      return {
        ok: false,
        message: 'This session is already cancelled.',
        data: null
      };
    }

    var offer = getOfferById(state, booking.offerId);
    var slot = getSlotById(offer, booking.slotId);
    if (!slot) {
      return { ok: false, message: 'Associated slot not found.', data: null };
    }

    var msLeft = slot.startTime - now;
    var fullRefund = msLeft >= TWO_HOURS_MS;
    var refund = fullRefund ? booking.cost : Math.floor(booking.cost * 0.5);

    return {
      ok: true,
      message: fullRefund
        ? 'Full refund available.'
        : 'Less than 2 hours remaining: 50% refund applies.',
      data: {
        booking: booking,
        offer: offer,
        slot: slot,
        cost: booking.cost,
        refund: refund,
        fullRefund: fullRefund,
        hoursLeft: msLeft / (60 * 60 * 1000)
      }
    };
  }

  function cancelBooking(state, params, opts) {
    var now = getNow(opts);
    var preview = previewCancelRefund(state, params, { now: now });
    if (!preview.ok) {
      return preview;
    }

    var booking = preview.data.booking;
    var offer = preview.data.offer;
    var slot = preview.data.slot;
    var refund = preview.data.refund;
    var fullRefund = preview.data.fullRefund;

    var ledgerEntry = {
      id: generateUniqueId('led', state.ledger),
      memberId: booking.learnerId,
      type: 'refund',
      amount: refund,
      date: now,
      bookingId: booking.id,
      offerTitle: offer ? offer.title : 'Skill Session'
    };

    booking.status = 'Cancelled';
    booking.cancelledAt = now;
    booking.refundAmount = refund;
    slot.bookingId = null; // Free slot so it can be booked again
    state.ledger.push(ledgerEntry);

    var newBalance = getMemberBalance(state, booking.learnerId);
    return {
      ok: true,
      message:
        'Session cancelled (' +
        (fullRefund ? '100%' : '50%') +
        ' refund: ' +
        refund +
        ' credit' +
        (refund === 1 ? '' : 's') +
        ').',
      data: {
        booking: booking,
        refund: refund,
        fullRefund: fullRefund,
        ledgerEntry: ledgerEntry,
        newBalance: newBalance
      }
    };
  }

  function completeBooking(state, params, opts) {
    var now = getNow(opts);
    var memberId = params && params.memberId;
    var bookingId = params && params.bookingId;

    var booking = getBookingById(state, bookingId);
    if (!booking) {
      return { ok: false, message: 'Booking not found.', data: null };
    }
    if (booking.mentorId !== memberId) {
      return {
        ok: false,
        message: 'Only the mentor of this offer can mark it completed.',
        data: null
      };
    }
    if (booking.status === 'Cancelled') {
      return {
        ok: false,
        message: 'Cancelled sessions cannot be completed.',
        data: null
      };
    }
    if (booking.status === 'Completed') {
      return {
        ok: false,
        message: 'Already completed.',
        data: null
      };
    }
    if (booking.status !== 'Booked') {
      return {
        ok: false,
        message: 'Only booked sessions can be completed.',
        data: null
      };
    }

    var offer = getOfferById(state, booking.offerId);
    var slot = getSlotById(offer, booking.slotId);
    if (!slot) {
      return { ok: false, message: 'Associated slot not found.', data: null };
    }

    if (now < slot.startTime) {
      return {
        ok: false,
        message: 'Session has not started yet.',
        data: null
      };
    }

    booking.status = 'Completed';
    booking.completedAt = now;

    var ledgerEntry = {
      id: generateUniqueId('led', state.ledger),
      memberId: booking.mentorId,
      type: 'earning',
      amount: booking.cost,
      date: now,
      bookingId: booking.id,
      offerTitle: offer ? offer.title : 'Skill Session'
    };
    state.ledger.push(ledgerEntry);

    var newBalance = getMemberBalance(state, booking.mentorId);
    return {
      ok: true,
      message:
        'Session marked Completed! +' +
        booking.cost +
        ' credit' +
        (booking.cost === 1 ? '' : 's') +
        ' added to your wallet.',
      data: {
        booking: booking,
        earned: booking.cost,
        ledgerEntry: ledgerEntry,
        newBalance: newBalance
      }
    };
  }

  function rateBooking(state, params) {
    var memberId = params && params.memberId;
    var bookingId = params && params.bookingId;
    var rating = params && params.rating;

    var booking = getBookingById(state, bookingId);
    if (!booking) {
      return { ok: false, message: 'Booking not found.', data: null };
    }
    if (booking.learnerId !== memberId) {
      return {
        ok: false,
        message: 'Only the learner who attended can rate this session.',
        data: null
      };
    }
    if (booking.status !== 'Completed') {
      return {
        ok: false,
        message: 'Only completed sessions can be rated.',
        data: null
      };
    }
    if (booking.rating !== null && booking.rating !== undefined) {
      return {
        ok: false,
        message: 'You already rated this session.',
        data: null
      };
    }
    if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return {
        ok: false,
        message: 'Rating must be a whole number from 1 to 5.',
        data: null
      };
    }

    var offer = getOfferById(state, booking.offerId);
    if (!offer) {
      return { ok: false, message: 'Associated offer not found.', data: null };
    }

    booking.rating = rating;
    offer.ratingSum += rating;
    offer.ratingCount += 1;

    return {
      ok: true,
      message: 'Thanks for your feedback! Rated ' + rating + ' / 5.',
      data: {
        booking: booking,
        offer: offer,
        averageRating: getOfferAverageRating(offer)
      }
    };
  }

  function createOffer(state, payload, opts) {
    var now = getNow(opts);
    var fieldErrors = {};

    var mentorId = payload && payload.mentorId;
    var mentor = getMember(state, mentorId);
    if (!mentor) {
      fieldErrors.mentorId = 'Valid mentor account is required.';
    }

    var rawTitle = payload && typeof payload.title === 'string' ? payload.title : '';
    var title = rawTitle.trim();
    if (title.length < 3 || title.length > 60) {
      fieldErrors.title = 'Title must be 3–60 characters (not just spaces).';
    }

    var category = payload && typeof payload.category === 'string' ? payload.category.trim() : '';
    if (!category || SkillSwap.Seed.CATEGORIES.indexOf(category) === -1) {
      fieldErrors.category = 'Please choose a valid category.';
    }

    var level = payload && typeof payload.level === 'string' ? payload.level.trim() : '';
    if (!level || SkillSwap.Seed.LEVELS.indexOf(level) === -1) {
      fieldErrors.level = 'Please choose Beginner, Intermediate, or Advanced.';
    }

    var durationMin = Number(payload && payload.durationMin);
    if (durationMin !== 30 && durationMin !== 60) {
      fieldErrors.durationMin = 'Duration must be 30 or 60 minutes.';
    }

    var cost = Number(payload && payload.cost);
    if (!Number.isInteger(cost) || cost < 1 || cost > 5) {
      fieldErrors.cost = 'Credit cost must be a whole number from 1 to 5.';
    }

    var slotTimes = payload && Array.isArray(payload.slotTimes) ? payload.slotTimes : [];
    var parsedTimes = [];
    if (slotTimes.length === 0) {
      fieldErrors.slots = 'At least one time slot is required.';
    } else {
      var seen = {};
      for (var i = 0; i < slotTimes.length; i++) {
        var t = Number(slotTimes[i]);
        if (!Number.isFinite(t)) {
          fieldErrors.slots = 'Please enter a valid date and time for every slot.';
          break;
        }
        if (t <= now) {
          fieldErrors.slots = 'Every time slot must be in the future.';
          break;
        }
        if (t > now + SEVEN_DAYS_MS) {
          fieldErrors.slots = 'Every time slot must be within the next 7 days.';
          break;
        }
        if (seen[t]) {
          fieldErrors.slots = 'Duplicate slot times are not allowed in the same offer.';
          break;
        }
        seen[t] = true;
        parsedTimes.push(t);
      }
    }

    var errorKeys = Object.keys(fieldErrors);
    if (errorKeys.length > 0) {
      return {
        ok: false,
        message: fieldErrors[errorKeys[0]],
        data: { fieldErrors: fieldErrors }
      };
    }

    parsedTimes.sort(function (a, b) {
      return a - b;
    });

    var offerId = generateUniqueId('off', state.offers);
    var slots = parsedTimes.map(function (t, idx) {
      return {
        id: offerId + '-sl-' + (idx + 1),
        startTime: t,
        bookingId: null
      };
    });

    var offer = {
      id: offerId,
      title: title,
      mentorId: mentorId,
      category: category,
      level: level,
      durationMin: durationMin,
      cost: cost,
      ratingSum: 0,
      ratingCount: 0,
      slots: slots
    };

    state.offers.push(offer);

    return {
      ok: true,
      message: 'Offer "' + title + '" created with ' + slots.length + ' slot' + (slots.length === 1 ? '' : 's') + '.',
      data: { offer: offer }
    };
  }

  function simulateBookingStartInPast(state, params, opts) {
    var now = getNow(opts);
    var bookingId = params && params.bookingId;
    var booking = getBookingById(state, bookingId);
    if (!booking || booking.status !== 'Booked') {
      return {
        ok: false,
        message: 'Select an active Booked session to move into the past.',
        data: null
      };
    }
    var offer = getOfferById(state, booking.offerId);
    var slot = getSlotById(offer, booking.slotId);
    if (!slot) {
      return { ok: false, message: 'Slot not found for booking.', data: null };
    }

    slot.startTime = now - 5 * 60 * 1000;
    return {
      ok: true,
      message:
        'Demo simulation: moved booking ' +
        booking.id +
        ' start time to 5 minutes ago (credits unchanged).',
      data: { booking: booking, slot: slot }
    };
  }

  function getRecommendedOffers(state, memberId, now) {
    var current = typeof now === 'number' ? now : Date.now();
    var bookedCategories = {};
    var hasHistory = false;
    for (var i = 0; i < state.bookings.length; i++) {
      var b = state.bookings[i];
      if (b.learnerId === memberId && b.status !== 'Cancelled') {
        var offer = getOfferById(state, b.offerId);
        if (offer) {
          bookedCategories[offer.category] = true;
          hasHistory = true;
        }
      }
    }
    if (!hasHistory) return [];

    return state.offers
      .filter(function (o) {
        return (
          o.mentorId !== memberId &&
          bookedCategories[o.category] &&
          getOpenSlots(o, current).length > 0
        );
      })
      .sort(function (a, b) {
        return (getOfferAverageRating(b) || 0) - (getOfferAverageRating(a) || 0);
      })
      .slice(0, 3);
  }

  function getMentorLeaderboard(state) {
    var stats = {};
    for (var i = 0; i < state.members.length; i++) {
      var m = state.members[i];
      stats[m.id] = {
        memberId: m.id,
        name: m.name,
        completedCount: 0,
        creditsEarned: 0,
        ratingSum: 0,
        ratingCount: 0
      };
    }

    for (var j = 0; j < state.bookings.length; j++) {
      var b = state.bookings[j];
      if (b.status === 'Completed' && stats[b.mentorId]) {
        stats[b.mentorId].completedCount += 1;
        stats[b.mentorId].creditsEarned += b.cost;
      }
    }

    for (var k = 0; k < state.offers.length; k++) {
      var o = state.offers[k];
      if (stats[o.mentorId]) {
        stats[o.mentorId].ratingSum += o.ratingSum;
        stats[o.mentorId].ratingCount += o.ratingCount;
      }
    }

    return Object.keys(stats)
      .map(function (id) {
        var s = stats[id];
        s.avgRating = s.ratingCount > 0 ? Number((s.ratingSum / s.ratingCount).toFixed(1)) : null;
        return s;
      })
      .sort(function (a, b) {
        if (b.completedCount !== a.completedCount) {
          return b.completedCount - a.completedCount;
        }
        return (b.avgRating || 0) - (a.avgRating || 0);
      });
  }

  function signUpMember(state, params) {
    var rawName = params && typeof params.name === 'string' ? params.name : '';
    var name = rawName.trim();
    var rawEmail = params && typeof params.email === 'string' ? params.email : '';
    var email = rawEmail.trim();

    if (name.length < 2 || name.length > 30) {
      return {
        ok: false,
        message: 'Name must be between 2 and 30 characters.',
        data: null
      };
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return {
        ok: false,
        message: 'Please enter a valid student email address (or leave it blank).',
        data: null
      };
    }

    var lowerName = name.toLowerCase();
    for (var i = 0; i < state.members.length; i++) {
      if (state.members[i].name.toLowerCase() === lowerName) {
        return {
          ok: false,
          message: 'A demo account named "' + state.members[i].name + '" already exists. Use Demo Sign In instead.',
          data: null
        };
      }
      if (email && state.members[i].email && state.members[i].email.toLowerCase() === email.toLowerCase()) {
        return {
          ok: false,
          message: 'That email is already linked to "' + state.members[i].name + '".',
          data: null
        };
      }
    }

    var memberId = generateUniqueId('mem', state.members);
    var member = {
      id: memberId,
      name: name,
      email: email,
      isDemoCustom: true
    };

    state.members.push(member);
    state.currentMemberId = member.id;

    return {
      ok: true,
      message: 'Welcome, ' + name + '! Demo account created with ' + STARTING_CREDITS + ' starting credits.',
      data: {
        member: member,
        balance: getMemberBalance(state, member.id)
      }
    };
  }

  function signInMember(state, params) {
    var raw = params && typeof params.identifier === 'string' ? params.identifier : '';
    var query = raw.trim().toLowerCase();
    if (!query) {
      return {
        ok: false,
        message: 'Enter a student name or email, or pick a demo account below.',
        data: null
      };
    }

    var found = null;
    for (var i = 0; i < state.members.length; i++) {
      var m = state.members[i];
      if (
        m.id.toLowerCase() === query ||
        m.name.toLowerCase() === query ||
        (m.email && m.email.toLowerCase() === query)
      ) {
        found = m;
        break;
      }
    }

    if (!found) {
      return {
        ok: false,
        message: 'No demo account found for "' + raw.trim() + '". Try Demo Sign Up!',
        data: null
      };
    }

    state.currentMemberId = found.id;
    return {
      ok: true,
      message: 'Signed in as ' + found.name + '.',
      data: {
        member: found,
        balance: getMemberBalance(state, found.id)
      }
    };
  }

  SkillSwap.Rules = {
    STARTING_CREDITS: STARTING_CREDITS,
    MAX_ACTIVE_BOOKINGS: MAX_ACTIVE_BOOKINGS,
    TWO_HOURS_MS: TWO_HOURS_MS,
    SEVEN_DAYS_MS: SEVEN_DAYS_MS,
    getMember: getMember,
    getMemberLedger: getMemberLedger,
    getLedgerSum: getLedgerSum,
    getMemberBalance: getMemberBalance,
    getOfferById: getOfferById,
    getSlotById: getSlotById,
    getBookingById: getBookingById,
    getOpenSlots: getOpenSlots,
    getOfferAverageRating: getOfferAverageRating,
    setCurrentMember: setCurrentMember,
    signUpMember: signUpMember,
    signInMember: signInMember,
    bookSlot: bookSlot,
    previewCancelRefund: previewCancelRefund,
    cancelBooking: cancelBooking,
    completeBooking: completeBooking,
    rateBooking: rateBooking,
    createOffer: createOffer,
    simulateBookingStartInPast: simulateBookingStartInPast,
    getRecommendedOffers: getRecommendedOffers,
    getMentorLeaderboard: getMentorLeaderboard
  };
})(window);
