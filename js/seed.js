(function (global) {
  'use strict';

  var SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  var CATEGORIES = [
    'Programming',
    'Languages',
    'Music',
    'Design',
    'Academics',
    'Creative Arts'
  ];

  var LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

  function floorTo30Min(ms) {
    var halfHour = 30 * 60 * 1000;
    return Math.floor(ms / halfHour) * halfHour;
  }

  function makeSlot(id, startTime, bookingId) {
    return {
      id: id,
      startTime: startTime,
      bookingId: bookingId || null
    };
  }

  function createSeedState(referenceNow) {
    var now = typeof referenceNow === 'number' ? referenceNow : Date.now();
    var base30 = floorTo30Min(now);
    var MIN = 60 * 1000;
    var HOUR = 60 * MIN;
    var DAY = 24 * HOUR;

    // 90 minutes from base30 guarantees 61..90 minutes from `now` and falls on :00 or :30
    var soonSlotA = base30 + 90 * MIN;
    var soonSlotB = base30 + 90 * MIN;

    var members = [
      { id: 'm1', name: 'Aarav' },
      { id: 'm2', name: 'Meera' },
      { id: 'm3', name: 'Rohan' },
      { id: 'm4', name: 'Ishita' },
      { id: 'm5', name: 'Kabir' }
    ];

    // 14 offers across 6 categories, all 3 levels, durations 30/60, costs 1..5
    var offers = [
      {
        id: 'off-1',
        title: 'JavaScript DOM & Event Mastery',
        mentorId: 'm2',
        category: 'Programming',
        level: 'Intermediate',
        durationMin: 60,
        cost: 3,
        ratingSum: 55,
        ratingCount: 12,
        slots: [
          makeSlot('sl-1-1', soonSlotA),
          makeSlot('sl-1-2', base30 + 5 * HOUR),
          makeSlot('sl-1-3', base30 + 1 * DAY + 3 * HOUR),
          makeSlot('sl-1-4', base30 + 2 * DAY + 6 * HOUR)
        ]
      },
      {
        id: 'off-2',
        title: 'Python Data Structures Bootcamp',
        mentorId: 'm3',
        category: 'Programming',
        level: 'Beginner',
        durationMin: 60,
        cost: 5,
        ratingSum: 44,
        ratingCount: 9,
        slots: [
          makeSlot('sl-2-1', base30 + 6 * HOUR),
          makeSlot('sl-2-2', base30 + 1 * DAY + 8 * HOUR),
          makeSlot('sl-2-3', base30 + 3 * DAY + 4 * HOUR),
          makeSlot('sl-2-4', base30 + 5 * DAY + 2 * HOUR)
        ]
      },
      {
        id: 'off-3',
        title: 'Git & Collaborative Workflows',
        mentorId: 'm1',
        category: 'Programming',
        level: 'Beginner',
        durationMin: 30,
        cost: 2,
        ratingSum: 24,
        ratingCount: 5,
        slots: [
          makeSlot('sl-3-1', base30 + 5 * HOUR),
          makeSlot('sl-3-2', base30 + 1 * DAY + 5 * HOUR),
          makeSlot('sl-3-3', base30 + 2 * DAY + 9 * HOUR)
        ]
      },
      {
        id: 'off-4',
        title: 'Conversational Spanish for Travel',
        mentorId: 'm4',
        category: 'Languages',
        level: 'Beginner',
        durationMin: 30,
        cost: 1,
        ratingSum: 38,
        ratingCount: 8,
        slots: [
          makeSlot('sl-4-1', soonSlotB),
          makeSlot('sl-4-2', base30 + 7 * HOUR),
          makeSlot('sl-4-3', base30 + 2 * DAY + 4 * HOUR),
          makeSlot('sl-4-4', base30 + 4 * DAY + 1 * HOUR)
        ]
      },
      {
        id: 'off-5',
        title: 'Japanese Hiragana & Everyday Phrases',
        mentorId: 'm2',
        category: 'Languages',
        level: 'Beginner',
        durationMin: 60,
        cost: 3,
        ratingSum: 29,
        ratingCount: 6,
        slots: [
          makeSlot('sl-5-1', base30 + 8 * HOUR),
          makeSlot('sl-5-2', base30 + 1 * DAY + 10 * HOUR),
          makeSlot('sl-5-3', base30 + 3 * DAY + 7 * HOUR)
        ]
      },
      {
        id: 'off-6',
        title: 'Acoustic Guitar Fingerpicking Basics',
        mentorId: 'm5',
        category: 'Music',
        level: 'Beginner',
        durationMin: 60,
        cost: 4,
        ratingSum: 34,
        ratingCount: 7,
        slots: [
          makeSlot('sl-6-1', base30 + 9 * HOUR),
          makeSlot('sl-6-2', base30 + 2 * DAY + 3 * HOUR),
          makeSlot('sl-6-3', base30 + 4 * DAY + 5 * HOUR),
          makeSlot('sl-6-4', base30 + 6 * DAY + 2 * HOUR)
        ]
      },
      {
        id: 'off-7',
        title: 'Music Theory & Chord Progressions',
        mentorId: 'm1',
        category: 'Music',
        level: 'Intermediate',
        durationMin: 30,
        cost: 3,
        ratingSum: 19,
        ratingCount: 4,
        slots: [
          makeSlot('sl-7-1', base30 + 10 * HOUR),
          makeSlot('sl-7-2', base30 + 2 * DAY + 7 * HOUR),
          makeSlot('sl-7-3', base30 + 5 * DAY + 4 * HOUR)
        ]
      },
      {
        id: 'off-8',
        title: 'Figma Auto-Layout & Design Systems',
        mentorId: 'm4',
        category: 'Design',
        level: 'Advanced',
        durationMin: 60,
        cost: 5,
        ratingSum: 49,
        ratingCount: 10,
        slots: [
          makeSlot('sl-8-1', base30 + 12 * HOUR),
          makeSlot('sl-8-2', base30 + 2 * DAY + 11 * HOUR),
          makeSlot('sl-8-3', base30 + 4 * DAY + 8 * HOUR),
          makeSlot('sl-8-4', base30 + 6 * DAY + 4 * HOUR)
        ]
      },
      {
        id: 'off-9',
        title: 'Clean Typography & Visual Hierarchy',
        mentorId: 'm5',
        category: 'Design',
        level: 'Intermediate',
        durationMin: 30,
        cost: 2,
        ratingSum: 0,
        ratingCount: 0,
        slots: [
          makeSlot('sl-9-1', base30 + 4 * HOUR),
          makeSlot('sl-9-2', base30 + 1 * DAY + 7 * HOUR),
          makeSlot('sl-9-3', base30 + 3 * DAY + 2 * HOUR)
        ]
      },
      {
        id: 'off-10',
        title: 'Linear Algebra Intuition & Matrix Proofs',
        mentorId: 'm3',
        category: 'Academics',
        level: 'Advanced',
        durationMin: 60,
        cost: 4,
        ratingSum: 42,
        ratingCount: 9,
        slots: [
          makeSlot('sl-10-1', base30 + 14 * HOUR),
          makeSlot('sl-10-2', base30 + 2 * DAY + 5 * HOUR),
          makeSlot('sl-10-3', base30 + 5 * DAY + 6 * HOUR)
        ]
      },
      {
        id: 'off-11',
        title: 'Probability & Exam Problem Solving',
        mentorId: 'm1',
        category: 'Academics',
        level: 'Intermediate',
        durationMin: 60,
        cost: 3,
        ratingSum: 27,
        ratingCount: 6,
        slots: [
          makeSlot('sl-11-1', base30 + 16 * HOUR),
          makeSlot('sl-11-2', base30 + 3 * DAY + 6 * HOUR),
          makeSlot('sl-11-3', base30 + 5 * DAY + 8 * HOUR)
        ]
      },
      {
        id: 'off-12',
        title: 'Watercolor Landscapes & Color Mixing',
        mentorId: 'm4',
        category: 'Creative Arts',
        level: 'Beginner',
        durationMin: 60,
        cost: 2,
        ratingSum: 23,
        ratingCount: 5,
        slots: [
          makeSlot('sl-12-1', base30 - 1 * DAY, 'SS-20261214-SEED01'),
          makeSlot('sl-12-2', base30 + 18 * HOUR),
          makeSlot('sl-12-3', base30 + 3 * DAY + 9 * HOUR),
          makeSlot('sl-12-4', base30 + 6 * DAY + 1 * HOUR)
        ]
      },
      {
        id: 'off-13',
        title: 'Digital Portrait Sketching in Procreate',
        mentorId: 'm2',
        category: 'Creative Arts',
        level: 'Advanced',
        durationMin: 30,
        cost: 4,
        ratingSum: 31,
        ratingCount: 7,
        slots: [
          makeSlot('sl-13-1', base30 + 20 * HOUR),
          makeSlot('sl-13-2', base30 + 3 * DAY + 3 * HOUR),
          makeSlot('sl-13-3', base30 + 4 * DAY + 9 * HOUR)
        ]
      },
      {
        // Fully Booked offer at initial load (all slots taken by seeded bookings)
        id: 'off-14',
        title: 'Public Speaking & Slide Storytelling',
        mentorId: 'm5',
        category: 'Academics',
        level: 'Intermediate',
        durationMin: 30,
        cost: 2,
        ratingSum: 47,
        ratingCount: 10,
        slots: [
          makeSlot('sl-14-1', base30 + 11 * HOUR, 'SS-20261215-SEED02'),
          makeSlot('sl-14-2', base30 + 2 * DAY + 2 * HOUR, 'SS-20261215-SEED03'),
          makeSlot('sl-14-3', base30 + 4 * DAY + 3 * HOUR, 'SS-20261215-SEED04')
        ]
      }
    ];

    // Seeded bookings + matching ledger entries so every credit reconciles cleanly
    // Aarav (m1) starts with 0 bookings and full 10 credits for clean testing.
    var bookings = [
      {
        id: 'SS-20261214-SEED01',
        offerId: 'off-12',
        slotId: 'sl-12-1',
        learnerId: 'm3',
        mentorId: 'm4',
        cost: 2,
        status: 'Completed',
        createdAt: now - 2 * DAY,
        completedAt: now - 22 * HOUR,
        cancelledAt: null,
        refundAmount: null,
        rating: 5
      },
      {
        id: 'SS-20261215-SEED02',
        offerId: 'off-14',
        slotId: 'sl-14-1',
        learnerId: 'm2',
        mentorId: 'm5',
        cost: 2,
        status: 'Booked',
        createdAt: now - 4 * HOUR,
        completedAt: null,
        cancelledAt: null,
        refundAmount: null,
        rating: null
      },
      {
        id: 'SS-20261215-SEED03',
        offerId: 'off-14',
        slotId: 'sl-14-2',
        learnerId: 'm3',
        mentorId: 'm5',
        cost: 2,
        status: 'Booked',
        createdAt: now - 3 * HOUR,
        completedAt: null,
        cancelledAt: null,
        refundAmount: null,
        rating: null
      },
      {
        id: 'SS-20261215-SEED04',
        offerId: 'off-14',
        slotId: 'sl-14-3',
        learnerId: 'm4',
        mentorId: 'm5',
        cost: 2,
        status: 'Booked',
        createdAt: now - 2 * HOUR,
        completedAt: null,
        cancelledAt: null,
        refundAmount: null,
        rating: null
      }
    ];

    var ledger = [
      {
        id: 'led-seed-1',
        memberId: 'm3',
        type: 'booking',
        amount: -2,
        date: now - 2 * DAY,
        bookingId: 'SS-20261214-SEED01',
        offerTitle: 'Watercolor Landscapes & Color Mixing'
      },
      {
        id: 'led-seed-2',
        memberId: 'm4',
        type: 'earning',
        amount: 2,
        date: now - 22 * HOUR,
        bookingId: 'SS-20261214-SEED01',
        offerTitle: 'Watercolor Landscapes & Color Mixing'
      },
      {
        id: 'led-seed-3',
        memberId: 'm2',
        type: 'booking',
        amount: -2,
        date: now - 4 * HOUR,
        bookingId: 'SS-20261215-SEED02',
        offerTitle: 'Public Speaking & Slide Storytelling'
      },
      {
        id: 'led-seed-4',
        memberId: 'm3',
        type: 'booking',
        amount: -2,
        date: now - 3 * HOUR,
        bookingId: 'SS-20261215-SEED03',
        offerTitle: 'Public Speaking & Slide Storytelling'
      },
      {
        id: 'led-seed-5',
        memberId: 'm4',
        type: 'booking',
        amount: -2,
        date: now - 2 * HOUR,
        bookingId: 'SS-20261215-SEED04',
        offerTitle: 'Public Speaking & Slide Storytelling'
      }
    ];

    return {
      version: 1,
      currentMemberId: 'm1',
      members: members,
      offers: offers,
      bookings: bookings,
      ledger: ledger
    };
  }

  SkillSwap.Seed = {
    CATEGORIES: CATEGORIES,
    LEVELS: LEVELS,
    createSeedState: createSeedState
  };
})(window);
