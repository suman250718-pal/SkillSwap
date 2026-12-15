(function (global) {
  'use strict';

  var SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(ms) {
    if (!ms) return '—';
    try {
      return new Date(ms).toLocaleString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch (e) {
      return new Date(ms).toString();
    }
  }

  function formatTimeRange(startMs, durationMin) {
    var start = new Date(startMs);
    var end = new Date(startMs + durationMin * 60 * 1000);
    var datePart = start.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
    var startTime = start.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit'
    });
    var endTime = end.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit'
    });
    return datePart + ' • ' + startTime + ' – ' + endTime;
  }

  function formatSignedAmount(n) {
    if (n > 0) return '+' + n;
    if (n < 0) return '−' + Math.abs(n);
    return '0';
  }

  function formatRelativeCountdown(startMs, now) {
    var diffMin = Math.round((startMs - now) / 60000);
    if (diffMin <= 0) {
      return 'Started ' + Math.abs(diffMin) + 'm ago (ready)';
    }
    if (diffMin < 60) {
      return 'Starts in ' + diffMin + 'm';
    }
    var hrs = Math.floor(diffMin / 60);
    var rem = diffMin % 60;
    return 'Starts in ' + hrs + 'h' + (rem > 0 ? ' ' + rem + 'm' : '');
  }

  function renderHeader(state) {
    var Rules = SkillSwap.Rules;
    var select = document.getElementById('memberSelect');
    var currentId = state.currentMemberId;

    select.innerHTML = state.members
      .map(function (m) {
        var bal = Rules.getMemberBalance(state, m.id);
        return (
          '<option value="' +
          escapeHtml(m.id) +
          '"' +
          (m.id === currentId ? ' selected' : '') +
          '>' +
          escapeHtml(m.name) +
          ' (' +
          bal +
          ' cr)</option>'
        );
      })
      .join('');

    var balance = Rules.getMemberBalance(state, currentId);
    document.getElementById('headerBalanceValue').textContent = String(balance);

    // Nav counts
    var learnerActiveCount = state.bookings.filter(function (b) {
      return b.learnerId === currentId && b.status === 'Booked';
    }).length;
    var mentorActiveCount = state.bookings.filter(function (b) {
      return b.mentorId === currentId && b.status === 'Booked';
    }).length;

    var sessBadge = document.getElementById('navSessionsCount');
    sessBadge.textContent = String(learnerActiveCount);
    sessBadge.hidden = learnerActiveCount === 0;

    var mentorBadge = document.getElementById('navMentorCount');
    mentorBadge.textContent = String(mentorActiveCount);
    mentorBadge.hidden = mentorActiveCount === 0;

    document.getElementById('storageWarning').hidden =
      SkillSwap.Store.isStorageAvailable();
  }

  function renderFilterOptions() {
    var Seed = SkillSwap.Seed;
    var catFilter = document.getElementById('categoryFilter');
    var lvlFilter = document.getElementById('levelFilter');
    var offerCat = document.getElementById('offerCategory');
    var offerLvl = document.getElementById('offerLevel');

    if (catFilter.options.length <= 1) {
      Seed.CATEGORIES.forEach(function (cat) {
        catFilter.insertAdjacentHTML(
          'beforeend',
          '<option value="' + escapeHtml(cat) + '">' + escapeHtml(cat) + '</option>'
        );
      });
    }
    if (lvlFilter.options.length <= 1) {
      Seed.LEVELS.forEach(function (lvl) {
        lvlFilter.insertAdjacentHTML(
          'beforeend',
          '<option value="' + escapeHtml(lvl) + '">' + escapeHtml(lvl) + '</option>'
        );
      });
    }
    if (offerCat.options.length === 0) {
      offerCat.innerHTML =
        '<option value="">Select category</option>' +
        Seed.CATEGORIES.map(function (cat) {
          return '<option value="' + escapeHtml(cat) + '">' + escapeHtml(cat) + '</option>';
        }).join('');
    }
    if (offerLvl.options.length === 0) {
      offerLvl.innerHTML =
        '<option value="">Select level</option>' +
        Seed.LEVELS.map(function (lvl) {
          return '<option value="' + escapeHtml(lvl) + '">' + escapeHtml(lvl) + '</option>';
        }).join('');
    }
  }

  function renderMarketplace(state, filters) {
    var Rules = SkillSwap.Rules;
    var now = Date.now();
    var currentMemberId = state.currentMemberId;

    // Optional: Recommendations strip based on previously booked categories
    var recSection = document.getElementById('recommendedSection');
    var recs = Rules.getRecommendedOffers(state, currentMemberId, now);
    if (recs.length > 0) {
      recSection.hidden = false;
      recSection.innerHTML =
        '<div class="recommended-head">' +
        '<h3>Recommended for You</h3>' +
        '<span class="muted-text">Based on categories you have booked</span>' +
        '</div>' +
        '<div class="recommended-list">' +
        recs
          .map(function (o) {
            var mentor = Rules.getMember(state, o.mentorId);
            var avg = Rules.getOfferAverageRating(o);
            return (
              '<div class="recommended-item">' +
              '<div>' +
              '<strong>' +
              escapeHtml(o.title) +
              '</strong>' +
              '<div class="muted-text">' +
              escapeHtml(mentor ? mentor.name : 'Unknown') +
              ' • ' +
              o.cost +
              ' cr • ' +
              (avg !== null ? '★ ' + avg.toFixed(1) : 'New') +
              '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-open-offer="' +
              escapeHtml(o.id) +
              '">View</button>' +
              '</div>'
            );
          })
          .join('') +
        '</div>';
    } else {
      recSection.hidden = true;
      recSection.innerHTML = '';
    }

    var query = (filters.query || '').trim().toLowerCase();
    var category = filters.category || 'all';
    var level = filters.level || 'all';
    var sortBy = filters.sortBy || 'cost_asc';

    var filtered = state.offers.filter(function (offer) {
      var mentor = Rules.getMember(state, offer.mentorId);
      var mentorName = mentor ? mentor.name.toLowerCase() : '';
      var titleMatch = offer.title.toLowerCase().indexOf(query) !== -1;
      var mentorMatch = mentorName.indexOf(query) !== -1;

      if (query && !titleMatch && !mentorMatch) return false;
      if (category !== 'all' && offer.category !== category) return false;
      if (level !== 'all' && offer.level !== level) return false;
      return true;
    });

    filtered.sort(function (a, b) {
      if (sortBy === 'cost_asc') {
        return a.cost - b.cost || (Rules.getOfferAverageRating(b) || 0) - (Rules.getOfferAverageRating(a) || 0);
      }
      if (sortBy === 'cost_desc') {
        return b.cost - a.cost || (Rules.getOfferAverageRating(b) || 0) - (Rules.getOfferAverageRating(a) || 0);
      }
      if (sortBy === 'rating_desc') {
        var rA = Rules.getOfferAverageRating(a);
        var rB = Rules.getOfferAverageRating(b);
        var scoreA = rA === null ? -1 : rA;
        var scoreB = rB === null ? -1 : rB;
        return scoreB - scoreA || a.cost - b.cost;
      }
      return 0;
    });

    var meta = document.getElementById('marketplaceMeta');
    meta.textContent =
      'Showing ' +
      filtered.length +
      ' of ' +
      state.offers.length +
      ' skill offers';

    var grid = document.getElementById('offersGrid');
    var empty = document.getElementById('marketplaceEmpty');

    if (filtered.length === 0) {
      grid.innerHTML = '';
      empty.hidden = false;
    } else {
      empty.hidden = true;
      grid.innerHTML = filtered
        .map(function (offer) {
          var mentor = Rules.getMember(state, offer.mentorId);
          var isOwn = offer.mentorId === currentMemberId;
          var openSlots = Rules.getOpenSlots(offer, now);
          var isFullyBooked = openSlots.length === 0;
          var avg = Rules.getOfferAverageRating(offer);
          var ratingText =
            avg !== null
              ? '★ ' + avg.toFixed(1) + ' (' + offer.ratingCount + ')'
              : 'New';

          return (
            '<article class="offer-card">' +
              '<div>' +
                '<div class="offer-badges">' +
                  '<span class="badge badge-category">' + escapeHtml(offer.category) + '</span>' +
                  '<span class="badge badge-level">' + escapeHtml(offer.level) + '</span>' +
                  (isOwn ? '<span class="badge badge-own">Your offer</span>' : '') +
                  (isFullyBooked ? '<span class="badge badge-full">Fully Booked</span>' : '') +
                '</div>' +
                '<h3 class="offer-title">' + escapeHtml(offer.title) + '</h3>' +
                '<div class="offer-mentor">Mentor: <strong>' + escapeHtml(mentor ? mentor.name : 'Unknown') + '</strong></div>' +
              '</div>' +
              '<div class="offer-facts">' +
                '<div class="offer-fact"><span>Cost</span><strong>' + offer.cost + ' credit' + (offer.cost === 1 ? '' : 's') + '</strong></div>' +
                '<div class="offer-fact"><span>Duration</span><strong>' + offer.durationMin + ' min</strong></div>' +
                '<div class="offer-fact"><span>Rating</span><strong>' + escapeHtml(ratingText) + '</strong></div>' +
                '<div class="offer-fact"><span>Availability</span><strong>' + openSlots.length + ' open slot' + (openSlots.length === 1 ? '' : 's') + '</strong></div>' +
              '</div>' +
              '<div class="offer-footer">' +
                '<span class="slots-left ' + (isFullyBooked ? 'none' : '') + '">' +
                  (isFullyBooked ? 'No open slots' : openSlots.length + ' slot' + (openSlots.length === 1 ? '' : 's') + ' available') +
                '</span>' +
                (isFullyBooked
                  ? '<button type="button" class="btn btn-secondary btn-sm" disabled>Fully Booked</button>'
                  : '<button type="button" class="btn btn-primary btn-sm" data-open-offer="' + escapeHtml(offer.id) + '">View Slots &amp; Book</button>') +
              '</div>' +
            '</article>'
          );
        })
        .join('');
    }

    // Optional: Mentor Leaderboard
    var leaders = Rules.getMentorLeaderboard(state);
    var leaderEl = document.getElementById('leaderboardList');
    leaderEl.innerHTML = leaders
      .map(function (entry, idx) {
        return (
          '<div class="leaderboard-item">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<span class="leader-rank">' + (idx + 1) + '</span>' +
              '<div>' +
                '<strong>' + escapeHtml(entry.name) + '</strong>' +
                '<div class="muted-text" style="font-size:0.8rem;">' +
                  entry.completedCount + ' completed • ' + entry.creditsEarned + ' cr earned' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<span class="badge badge-level">' +
              (entry.avgRating !== null ? '★ ' + entry.avgRating.toFixed(1) : 'New') +
            '</span>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderSlotModal(state, offerId, inlineErrorMsg) {
    var Rules = SkillSwap.Rules;
    var now = Date.now();
    var offer = Rules.getOfferById(state, offerId);
    if (!offer) return;

    var mentor = Rules.getMember(state, offer.mentorId);
    var balance = Rules.getMemberBalance(state, state.currentMemberId);
    var avg = Rules.getOfferAverageRating(offer);

    document.getElementById('slotModalMeta').textContent =
      offer.category + ' • ' + offer.level;
    document.getElementById('slotModalTitle').textContent = offer.title;

    var sortedSlots = offer.slots.slice().sort(function (a, b) {
      return a.startTime - b.startTime;
    });

    var errorHtml = inlineErrorMsg
      ? '<div class="alert alert-error" role="alert">' + escapeHtml(inlineErrorMsg) + '</div>'
      : '';

    var ownNotice =
      offer.mentorId === state.currentMemberId
        ? '<div class="alert alert-warning">This is your own offer. Clicking a slot will demonstrate the self-booking block rule.</div>'
        : '';

    var slotsHtml = sortedSlots
      .map(function (slot) {
        var isTaken = slot.bookingId !== null;
        var isPast = slot.startTime <= now;
        var statusLabel = 'Free';
        if (isTaken) statusLabel = 'Taken';
        else if (isPast) statusLabel = 'Past';

        return (
          '<button type="button" class="slot-picker-btn ' +
          (isTaken || isPast ? 'is-taken' : '') +
          '" data-book-offer="' +
          escapeHtml(offer.id) +
          '" data-book-slot="' +
          escapeHtml(slot.id) +
          '">' +
            '<div>' +
              '<div><strong>' + escapeHtml(formatTimeRange(slot.startTime, offer.durationMin)) + '</strong></div>' +
              '<div class="muted-text" style="font-size:0.8rem;">' +
                (isTaken
                  ? 'Already booked (' + escapeHtml(slot.bookingId) + ') — click to verify block'
                  : isPast
                  ? 'In the past — click to verify block'
                  : 'Available • Click to book for ' + offer.cost + ' credit' + (offer.cost === 1 ? '' : 's')) +
              '</div>' +
            '</div>' +
            '<span class="badge ' +
              (isTaken || isPast ? 'badge-full' : 'badge-completed') +
            '">' + statusLabel + '</span>' +
          '</button>'
        );
      })
      .join('');

    document.getElementById('slotModalBody').innerHTML =
      errorHtml +
      ownNotice +
      '<div class="confirm-details">' +
        '<div class="confirm-row"><span>Mentor</span><strong>' + escapeHtml(mentor ? mentor.name : 'Unknown') + '</strong></div>' +
        '<div class="confirm-row"><span>Duration &amp; Cost</span><strong>' + offer.durationMin + ' min • ' + offer.cost + ' credit' + (offer.cost === 1 ? '' : 's') + '</strong></div>' +
        '<div class="confirm-row"><span>Rating</span><strong>' + (avg !== null ? '★ ' + avg.toFixed(1) + ' (' + offer.ratingCount + ')' : 'New') + '</strong></div>' +
        '<div class="confirm-row"><span>Your Current Balance</span><strong>' + balance + ' credits</strong></div>' +
      '</div>' +
      '<div class="slot-picker-list">' + slotsHtml + '</div>';
  }

  function renderWallet(state) {
    var Rules = SkillSwap.Rules;
    var memberId = state.currentMemberId;
    var balance = Rules.getMemberBalance(state, memberId);
    var ledgerSum = Rules.getLedgerSum(state, memberId);
    var entries = Rules.getMemberLedger(state, memberId);

    document.getElementById('walletSummary').innerHTML =
      '<div class="stat-card">' +
        '<div class="stat-label">Current Balance</div>' +
        '<div class="stat-value">' + balance + ' credits</div>' +
      '</div>' +
      '<div class="stat-card">' +
        '<div class="stat-label">Starting Credits</div>' +
        '<div class="stat-value">' + Rules.STARTING_CREDITS + ' credits</div>' +
      '</div>' +
      '<div class="stat-card">' +
        '<div class="stat-label">Net Ledger Sum</div>' +
        '<div class="stat-value">' + formatSignedAmount(ledgerSum) + ' credits</div>' +
      '</div>';

    var reconciles = balance === Rules.STARTING_CREDITS + ledgerSum;
    var banner = document.getElementById('reconciliationBanner');
    banner.className = 'reconciliation-banner' + (reconciles ? '' : ' mismatch');
    banner.textContent =
      'Balance ' +
      balance +
      ' = ' +
      Rules.STARTING_CREDITS +
      ' starting + (' +
      formatSignedAmount(ledgerSum) +
      ') ledger ' +
      (reconciles ? '✓' : '✗');

    var wrap = document.getElementById('ledgerTableWrap');
    var empty = document.getElementById('walletEmpty');

    if (entries.length === 0) {
      wrap.innerHTML = '';
      empty.hidden = false;
      return;
    }

    empty.hidden = true;

    // Sort oldest -> newest to compute chronological running balance, then reverse for display
    var chronological = entries.slice().sort(function (a, b) {
      return a.date - b.date;
    });
    var running = Rules.STARTING_CREDITS;
    var withRunning = chronological.map(function (item) {
      running += item.amount;
      return {
        entry: item,
        runningBalance: running
      };
    });
    withRunning.reverse();

    wrap.innerHTML =
      '<table>' +
        '<thead>' +
          '<tr>' +
            '<th>Date / Time</th>' +
            '<th>Type</th>' +
            '<th>Amount</th>' +
            '<th>Related Session</th>' +
            '<th>Running Balance</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody>' +
          withRunning
            .map(function (row) {
              var e = row.entry;
              var amtClass =
                e.amount > 0 ? 'amount-pos' : e.amount < 0 ? 'amount-neg' : 'amount-zero';
              var typeBadgeClass =
                e.type === 'earning'
                  ? 'badge-completed'
                  : e.type === 'refund'
                  ? 'badge-booked'
                  : 'badge-cancelled';
              return (
                '<tr>' +
                  '<td>' + escapeHtml(formatDateTime(e.date)) + '</td>' +
                  '<td><span class="badge ' + typeBadgeClass + '">' + escapeHtml(e.type) + '</span></td>' +
                  '<td class="' + amtClass + '">' + formatSignedAmount(e.amount) + '</td>' +
                  '<td>' +
                    '<div><strong>' + escapeHtml(e.offerTitle) + '</strong></div>' +
                    '<div class="mono muted-text">' + escapeHtml(e.bookingId) + '</div>' +
                  '</td>' +
                  '<td><strong>' + row.runningBalance + '</strong></td>' +
                '</tr>'
              );
            })
            .join('') +
        '</tbody>' +
      '</table>';
  }

  function renderSessions(state) {
    var Rules = SkillSwap.Rules;
    var memberId = state.currentMemberId;
    var myBookings = state.bookings
      .filter(function (b) {
        return b.learnerId === memberId;
      })
      .slice()
      .sort(function (a, b) {
        return b.createdAt - a.createdAt;
      });

    var listEl = document.getElementById('sessionsList');
    var emptyEl = document.getElementById('sessionsEmpty');

    if (myBookings.length === 0) {
      listEl.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    listEl.innerHTML = myBookings
      .map(function (b) {
        var offer = Rules.getOfferById(state, b.offerId);
        var slot = Rules.getSlotById(offer, b.slotId);
        var mentor = Rules.getMember(state, b.mentorId);
        var statusClass =
          b.status === 'Booked'
            ? 'badge-booked'
            : b.status === 'Completed'
            ? 'badge-completed'
            : 'badge-cancelled';

        var actionHtml = '';
        if (b.status === 'Booked') {
          actionHtml =
            '<span class="muted-text">2-hour rule: 100% refund ≥ 2h before start, 50% (rounded down) &lt; 2h.</span>' +
            '<button type="button" class="btn btn-outline-danger btn-sm" data-cancel-booking="' +
            escapeHtml(b.id) +
            '">Cancel Session</button>';
        } else if (b.status === 'Completed') {
          if (b.rating === null || b.rating === undefined) {
            var stars = [1, 2, 3, 4, 5]
              .map(function (n) {
                return (
                  '<button type="button" class="star-btn" data-rate-booking="' +
                  escapeHtml(b.id) +
                  '" data-rate-value="' +
                  n +
                  '" aria-label="Rate ' +
                  n +
                  ' out of 5">' +
                  n +
                  ' ★</button>'
                );
              })
              .join('');
            actionHtml =
              '<span><strong>Rate this session:</strong></span>' +
              '<div class="rating-controls">' +
              stars +
              '</div>';
          } else {
            var filled = '★★★★★'.slice(0, b.rating) + '☆☆☆☆☆'.slice(0, 5 - b.rating);
            actionHtml =
              '<span class="badge badge-completed">Your rating: ' +
              filled +
              ' (' +
              b.rating +
              '/5)</span>';
          }
        } else if (b.status === 'Cancelled') {
          actionHtml =
            '<span class="muted-text">Cancelled • Refunded ' +
            (b.refundAmount != null ? b.refundAmount : 0) +
            ' credit' +
            (b.refundAmount === 1 ? '' : 's') +
            '</span>';
        }

        return (
          '<article class="session-card">' +
            '<div class="session-top">' +
              '<div>' +
                '<div class="mono muted-text">' + escapeHtml(b.id) + '</div>' +
                '<h3 style="margin:2px 0 0;">' + escapeHtml(offer ? offer.title : 'Skill Session') + '</h3>' +
              '</div>' +
              '<span class="badge ' + statusClass + '">' + escapeHtml(b.status) + '</span>' +
            '</div>' +
            '<div class="session-meta">' +
              '<span>Mentor: <strong>' + escapeHtml(mentor ? mentor.name : 'Unknown') + '</strong></span>' +
              '<span>Time: <strong>' + escapeHtml(slot && offer ? formatTimeRange(slot.startTime, offer.durationMin) : '—') + '</strong></span>' +
              '<span>Cost: <strong>' + b.cost + ' credit' + (b.cost === 1 ? '' : 's') + '</strong></span>' +
            '</div>' +
            '<div class="session-actions">' + actionHtml + '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  function renderMentorDesk(state) {
    var Rules = SkillSwap.Rules;
    var now = Date.now();
    var mentorId = state.currentMemberId;

    // 1. My Published Offers
    var myOffers = state.offers.filter(function (o) {
      return o.mentorId === mentorId;
    });
    var offersEl = document.getElementById('mentorOffersList');
    var offersEmpty = document.getElementById('mentorOffersEmpty');

    if (myOffers.length === 0) {
      offersEl.innerHTML = '';
      offersEmpty.hidden = false;
    } else {
      offersEmpty.hidden = true;
      offersEl.innerHTML = myOffers
        .map(function (o) {
          var openCount = Rules.getOpenSlots(o, now).length;
          var avg = Rules.getOfferAverageRating(o);
          var chips = o.slots
            .slice()
            .sort(function (a, b) {
              return a.startTime - b.startTime;
            })
            .map(function (sl) {
              return (
                '<span class="slot-chip ' +
                (sl.bookingId ? 'taken' : '') +
                '">' +
                escapeHtml(formatDateTime(sl.startTime)) +
                (sl.bookingId ? ' (Booked)' : ' (Free)') +
                '</span>'
              );
            })
            .join('');
          return (
            '<div class="mentor-offer-item">' +
              '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">' +
                '<strong>' + escapeHtml(o.title) + '</strong>' +
                '<span class="badge badge-category">' + o.cost + ' cr</span>' +
              '</div>' +
              '<div class="muted-text" style="font-size:0.84rem;">' +
                escapeHtml(o.category) + ' • ' + escapeHtml(o.level) + ' • ' + o.durationMin + ' min • ' +
                (avg !== null ? '★ ' + avg.toFixed(1) + ' (' + o.ratingCount + ')' : 'New') +
                ' • ' + openCount + '/' + o.slots.length + ' open' +
              '</div>' +
              '<div class="slot-chips">' + chips + '</div>' +
            '</div>'
          );
        })
        .join('');
    }

    // 2. Bookings on My Offers (sorted by slot startTime ascending — earliest first)
    var mentorBookings = state.bookings
      .filter(function (b) {
        return b.mentorId === mentorId;
      })
      .map(function (b) {
        var offer = Rules.getOfferById(state, b.offerId);
        var slot = Rules.getSlotById(offer, b.slotId);
        return {
          booking: b,
          offer: offer,
          slot: slot,
          startTime: slot ? slot.startTime : b.createdAt
        };
      })
      .sort(function (a, b) {
        return a.startTime - b.startTime;
      });

    var bookingsWrap = document.getElementById('mentorBookingsWrap');
    var bookingsEmpty = document.getElementById('mentorBookingsEmpty');

    if (mentorBookings.length === 0) {
      bookingsWrap.innerHTML = '';
      bookingsEmpty.hidden = false;
    } else {
      bookingsEmpty.hidden = true;
      bookingsWrap.innerHTML =
        '<table>' +
          '<thead>' +
            '<tr>' +
              '<th>Booking ID</th>' +
              '<th>Learner</th>' +
              '<th>Skill</th>' +
              '<th>Start Time</th>' +
              '<th>Credits</th>' +
              '<th>Status</th>' +
              '<th>Action</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody>' +
            mentorBookings
              .map(function (row) {
                var b = row.booking;
                var learner = Rules.getMember(state, b.learnerId);
                var statusClass =
                  b.status === 'Booked'
                    ? 'badge-booked'
                    : b.status === 'Completed'
                    ? 'badge-completed'
                    : 'badge-cancelled';

                var actionCell = '—';
                if (b.status === 'Booked') {
                  actionCell =
                    '<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">' +
                      '<button type="button" class="btn btn-primary btn-sm" data-complete-booking="' +
                      escapeHtml(b.id) +
                      '">Mark Completed</button>' +
                      '<span class="muted-text" style="font-size:0.75rem;">' +
                        escapeHtml(formatRelativeCountdown(row.startTime, now)) +
                      '</span>' +
                    '</div>';
                } else if (b.status === 'Completed') {
                  actionCell = '<span class="amount-pos">Completed ✓</span>';
                }

                return (
                  '<tr>' +
                    '<td class="mono">' + escapeHtml(b.id) + '</td>' +
                    '<td><strong>' + escapeHtml(learner ? learner.name : 'Unknown') + '</strong></td>' +
                    '<td>' + escapeHtml(row.offer ? row.offer.title : 'Skill Session') + '</td>' +
                    '<td>' + escapeHtml(formatDateTime(row.startTime)) + '</td>' +
                    '<td>' + b.cost + ' cr</td>' +
                    '<td><span class="badge ' + statusClass + '">' + escapeHtml(b.status) + '</span></td>' +
                    '<td>' + actionCell + '</td>' +
                  '</tr>'
                );
              })
              .join('') +
          '</tbody>' +
        '</table>';
    }

    // 3. Demo Tools select of active Booked sessions
    var demoSelect = document.getElementById('demoBookingSelect');
    var simBtn = document.getElementById('simulatePastBtn');
    var activeBooked = state.bookings
      .filter(function (b) {
        return b.status === 'Booked';
      })
      .sort(function (a, b) {
        // Put current mentor's bookings first
        var aOwn = a.mentorId === mentorId ? 0 : 1;
        var bOwn = b.mentorId === mentorId ? 0 : 1;
        return aOwn - bOwn;
      });

    if (activeBooked.length === 0) {
      demoSelect.innerHTML = '<option value="">No active Booked sessions available</option>';
      demoSelect.disabled = true;
      simBtn.disabled = true;
    } else {
      demoSelect.disabled = false;
      simBtn.disabled = false;
      demoSelect.innerHTML = activeBooked
        .map(function (b) {
          var offer = Rules.getOfferById(state, b.offerId);
          var slot = Rules.getSlotById(offer, b.slotId);
          var learner = Rules.getMember(state, b.learnerId);
          var mentor = Rules.getMember(state, b.mentorId);
          return (
            '<option value="' + escapeHtml(b.id) + '">' +
              escapeHtml(b.id) + ' — ' +
              escapeHtml(offer ? offer.title : 'Session') +
              ' (' + escapeHtml(learner ? learner.name : '?') + ' → ' + escapeHtml(mentor ? mentor.name : '?') +
              ', ' + escapeHtml(slot ? formatDateTime(slot.startTime) : '') + ')' +
            '</option>'
          );
        })
        .join('');
    }
  }

  function showToast(message, type) {
    var container = document.getElementById('toastContainer');
    var toast = document.createElement('div');
    toast.className = 'toast ' + (type === 'error' ? 'toast-error' : 'toast-success');
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    container.appendChild(toast);

    global.setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 4500);
  }

  function clearOfferFormErrors() {
    var ids = ['err-title', 'err-category', 'err-level', 'err-durationMin', 'err-cost', 'err-slots'];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = '';
    });
  }

  function showOfferFormErrors(fieldErrors) {
    clearOfferFormErrors();
    if (!fieldErrors) return;
    Object.keys(fieldErrors).forEach(function (key) {
      var el = document.getElementById('err-' + key);
      if (el) el.textContent = fieldErrors[key];
    });
  }

  SkillSwap.UI = {
    escapeHtml: escapeHtml,
    formatDateTime: formatDateTime,
    formatTimeRange: formatTimeRange,
    renderHeader: renderHeader,
    renderFilterOptions: renderFilterOptions,
    renderMarketplace: renderMarketplace,
    renderSlotModal: renderSlotModal,
    renderWallet: renderWallet,
    renderSessions: renderSessions,
    renderMentorDesk: renderMentorDesk,
    showToast: showToast,
    clearOfferFormErrors: clearOfferFormErrors,
    showOfferFormErrors: showOfferFormErrors
  };
})(window);
