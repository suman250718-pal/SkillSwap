(function (global) {
  'use strict';

  var SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  function initApp() {
    var Store = SkillSwap.Store;
    var Rules = SkillSwap.Rules;
    var UI = SkillSwap.UI;

    var state = Store.loadState();
    var activeTab = 'marketplace';
    var openOfferId = null;
    var pendingConfirmAction = null;

    var filters = {
      query: '',
      category: 'all',
      level: 'all',
      sortBy: 'cost_asc'
    };

    // Apply saved theme
    var currentTheme = Store.loadTheme();
    applyTheme(currentTheme);

    function applyTheme(theme) {
      var valid = theme === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', valid);
      document.querySelectorAll('[data-theme-choice]').forEach(function (btn) {
        var active = btn.getAttribute('data-theme-choice') === valid;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    function saveAndRender() {
      Store.saveState(state);
      renderAll();
    }

    function renderAll() {
      UI.renderHeader(state);
      UI.renderFilterOptions();
      UI.renderMarketplace(state, filters);
      UI.renderWallet(state);
      UI.renderSessions(state);
      UI.renderMentorDesk(state);
      if (openOfferId && !document.getElementById('slotModal').hidden) {
        UI.renderSlotModal(state, openOfferId, null);
      }
    }

    function switchTab(tabName) {
      activeTab = tabName;
      var tabs = document.querySelectorAll('.nav-tab');
      tabs.forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-tab') === tabName);
      });

      var panels = document.querySelectorAll('.tab-panel');
      panels.forEach(function (panel) {
        var match = panel.id === 'tab-' + tabName;
        panel.hidden = !match;
        panel.classList.toggle('is-active', match);
      });
    }

    function openModal(id) {
      var el = document.getElementById(id);
      if (el) el.hidden = false;
    }

    function closeModal(id) {
      var el = document.getElementById(id);
      if (el) el.hidden = true;
      if (id === 'slotModal') openOfferId = null;
      if (id === 'actionConfirmModal') pendingConfirmAction = null;
    }

    function openActionConfirm(opts) {
      document.getElementById('actionConfirmTitle').textContent = opts.title;
      document.getElementById('actionConfirmBody').innerHTML = opts.bodyHtml;
      var okBtn = document.getElementById('actionConfirmOkBtn');
      okBtn.textContent = opts.confirmLabel || 'Confirm';
      okBtn.className = 'btn ' + (opts.confirmClass || 'btn-danger');
      pendingConfirmAction = opts.onConfirm;
      openModal('actionConfirmModal');
    }

    function toLocalDatetimeInputValue(ms) {
      var d = new Date(ms);
      var pad = function (n) {
        return n < 10 ? '0' + n : String(n);
      };
      return (
        d.getFullYear() +
        '-' +
        pad(d.getMonth() + 1) +
        '-' +
        pad(d.getDate()) +
        'T' +
        pad(d.getHours()) +
        ':' +
        pad(d.getMinutes())
      );
    }

    function addSlotInputRow(defaultValue) {
      var container = document.getElementById('slotInputsContainer');
      var row = document.createElement('div');
      row.className = 'slot-input-row';

      var input = document.createElement('input');
      input.type = 'datetime-local';
      input.className = 'input-control slot-datetime-input';
      input.setAttribute('aria-label', 'Session start date and time');
      if (defaultValue) {
        input.value = defaultValue;
      }

      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-outline-danger btn-sm';
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', function () {
        container.removeChild(row);
      });

      row.appendChild(input);
      row.appendChild(removeBtn);
      container.appendChild(row);
    }

    function seedInitialSlotRow() {
      var container = document.getElementById('slotInputsContainer');
      container.innerHTML = '';
      var tomorrow = Date.now() + 24 * 60 * 60 * 1000;
      var rounded = Math.ceil(tomorrow / (30 * 60 * 1000)) * (30 * 60 * 1000);
      addSlotInputRow(toLocalDatetimeInputValue(rounded));
    }

    // --- Event Listeners ---

    // Subtle Web Audio + vibration haptic feedback for buttons
    var audioCtx = null;
    function playHapticTap(isPrimary) {
      try {
        if (navigator.vibrate) {
          navigator.vibrate(isPrimary ? 10 : 6);
        }
        var AudioContextCtor = global.AudioContext || global.webkitAudioContext;
        if (!AudioContextCtor) return;
        if (!audioCtx) {
          audioCtx = new AudioContextCtor();
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
        var now = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = isPrimary ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(isPrimary ? 520 : 380, now);
        osc.frequency.exponentialRampToValueAtTime(isPrimary ? 190 : 140, now + 0.025);

        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.03);
      } catch (err) {
        // Ignore audio restrictions in restricted/headless contexts
      }
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (btn && !btn.disabled) {
        var isPrimary =
          btn.classList.contains('btn-primary') ||
          btn.classList.contains('nav-tab') ||
          btn.classList.contains('glass-icon-btn');
        playHapticTap(isPrimary);
      }
    });

    // Collapsible Left Navigation Drawer
    var sidebarEl = document.getElementById('leftSidebar');
    var sidebarBackdropEl = document.getElementById('sidebarBackdrop');
    var drawerToggleBtn = document.getElementById('navDrawerToggle');
    var sidebarCloseBtn = document.getElementById('sidebarCloseBtn');

    function setDrawerOpen(isOpen) {
      if (!sidebarEl) return;
      sidebarEl.classList.toggle('is-open', isOpen);
      if (sidebarBackdropEl) sidebarBackdropEl.hidden = !isOpen;
      if (drawerToggleBtn) drawerToggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    if (drawerToggleBtn) {
      drawerToggleBtn.addEventListener('click', function () {
        setDrawerOpen(!sidebarEl.classList.contains('is-open'));
      });
    }
    if (sidebarCloseBtn) {
      sidebarCloseBtn.addEventListener('click', function () {
        setDrawerOpen(false);
      });
    }
    if (sidebarBackdropEl) {
      sidebarBackdropEl.addEventListener('click', function () {
        setDrawerOpen(false);
      });
    }

    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
        setDrawerOpen(false);
      });
    });

    document.getElementById('headerBalanceBtn').addEventListener('click', function () {
      switchTab('wallet');
    });

    document.getElementById('goToMarketplaceBtn').addEventListener('click', function () {
      switchTab('marketplace');
    });

    // Member switcher
    document.getElementById('memberSelect').addEventListener('change', function (e) {
      var res = Rules.setCurrentMember(state, e.target.value);
      if (res.ok) {
        saveAndRender();
        UI.showToast(res.message, 'success');
      } else {
        UI.showToast(res.message, 'error');
      }
    });

    // Theme switcher (Light Glass / Dark Glass / Multi-Color Neon)
    document.querySelectorAll('[data-theme-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentTheme = btn.getAttribute('data-theme-choice');
        Store.saveTheme(currentTheme);
        applyTheme(currentTheme);
      });
    });

    // Reset Demo
    document.getElementById('resetDemoBtn').addEventListener('click', function () {
      openActionConfirm({
        title: 'Reset Demo Data?',
        bodyHtml:
          '<p>This will clear all saved bookings, created offers, ratings, and ledger changes from <code>localStorage</code> and restore the original 5 demo members and starting offers.</p>',
        confirmLabel: 'Reset Demo',
        confirmClass: 'btn-danger',
        onConfirm: function () {
          state = Store.resetState();
          filters.query = '';
          filters.category = 'all';
          filters.level = 'all';
          filters.sortBy = 'cost_asc';
          document.getElementById('searchInput').value = '';
          document.getElementById('categoryFilter').value = 'all';
          document.getElementById('levelFilter').value = 'all';
          document.getElementById('sortSelect').value = 'cost_asc';
          seedInitialSlotRow();
          UI.clearOfferFormErrors();
          renderAll();
          UI.showToast('Demo data restored to initial state.', 'success');
        }
      });
    });

    // Marketplace search, filters, sort
    document.getElementById('searchInput').addEventListener('input', function (e) {
      filters.query = e.target.value;
      UI.renderMarketplace(state, filters);
    });

    document.getElementById('categoryFilter').addEventListener('change', function (e) {
      filters.category = e.target.value;
      UI.renderMarketplace(state, filters);
    });

    document.getElementById('levelFilter').addEventListener('change', function (e) {
      filters.level = e.target.value;
      UI.renderMarketplace(state, filters);
    });

    document.getElementById('sortSelect').addEventListener('change', function (e) {
      filters.sortBy = e.target.value;
      UI.renderMarketplace(state, filters);
    });

    function resetMarketplaceFilters() {
      filters.query = '';
      filters.category = 'all';
      filters.level = 'all';
      filters.sortBy = 'cost_asc';
      document.getElementById('searchInput').value = '';
      document.getElementById('categoryFilter').value = 'all';
      document.getElementById('levelFilter').value = 'all';
      document.getElementById('sortSelect').value = 'cost_asc';
      UI.renderMarketplace(state, filters);
    }

    document.getElementById('clearFiltersBtn').addEventListener('click', resetMarketplaceFilters);
    document.getElementById('emptyClearFiltersBtn').addEventListener('click', resetMarketplaceFilters);

    // Open slot modal from offers grid or recommendations
    document.getElementById('tab-marketplace').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-open-offer]');
      if (!btn) return;
      openOfferId = btn.getAttribute('data-open-offer');
      UI.renderSlotModal(state, openOfferId, null);
      openModal('slotModal');
    });

    // Book a slot inside Slot Modal
    document.getElementById('slotModalBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-book-slot]');
      if (!btn) return;
      var offerId = btn.getAttribute('data-book-offer');
      var slotId = btn.getAttribute('data-book-slot');

      var res = Rules.bookSlot(state, {
        learnerId: state.currentMemberId,
        offerId: offerId,
        slotId: slotId
      });

      if (!res.ok) {
        UI.renderSlotModal(state, offerId, res.message);
        UI.showToast(res.message, 'error');
        return;
      }

      closeModal('slotModal');
      saveAndRender();
      UI.showToast(res.message, 'success');

      var booking = res.data.booking;
      var offer = res.data.offer;
      var slot = res.data.slot;
      var mentor = Rules.getMember(state, offer.mentorId);
      document.getElementById('confirmBookingBody').innerHTML =
        '<div class="confirm-details">' +
          '<div class="confirm-row"><span>Booking ID</span><strong class="mono">' + UI.escapeHtml(booking.id) + '</strong></div>' +
          '<div class="confirm-row"><span>Skill</span><strong>' + UI.escapeHtml(offer.title) + '</strong></div>' +
          '<div class="confirm-row"><span>Mentor</span><strong>' + UI.escapeHtml(mentor ? mentor.name : 'Unknown') + '</strong></div>' +
          '<div class="confirm-row"><span>Time</span><strong>' + UI.escapeHtml(UI.formatTimeRange(slot.startTime, offer.durationMin)) + '</strong></div>' +
          '<div class="confirm-row"><span>Credits Deducted</span><strong class="amount-neg">−' + booking.cost + ' credit' + (booking.cost === 1 ? '' : 's') + '</strong></div>' +
          '<div class="confirm-row"><span>New Balance</span><strong>' + res.data.newBalance + ' credits</strong></div>' +
        '</div>';
      openModal('confirmBookingModal');
    });

    document.getElementById('confirmGoSessionsBtn').addEventListener('click', function () {
      closeModal('confirmBookingModal');
      switchTab('sessions');
    });

    // Wallet CSV Export (Optional enhancement)
    document.getElementById('exportCsvBtn').addEventListener('click', function () {
      var member = Rules.getMember(state, state.currentMemberId);
      var entries = Rules.getMemberLedger(state, state.currentMemberId)
        .slice()
        .sort(function (a, b) {
          return a.date - b.date;
        });

      var csvEscape = function (val) {
        var s = String(val == null ? '' : val);
        if (/[",\n]/.test(s)) {
          return '"' + s.replace(/"/g, '""') + '"';
        }
        return s;
      };

      var running = Rules.STARTING_CREDITS;
      var rows = [['Date', 'Type', 'Amount', 'Booking ID', 'Offer Title', 'Running Balance']];
      entries.forEach(function (entry) {
        running += entry.amount;
        rows.push([
          new Date(entry.date).toISOString(),
          entry.type,
          entry.amount,
          entry.bookingId,
          entry.offerTitle,
          running
        ]);
      });

      var csvContent = rows
        .map(function (r) {
          return r.map(csvEscape).join(',');
        })
        .join('\n');

      var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'skillswap-ledger-' + (member ? member.name.toLowerCase() : 'member') + '.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      UI.showToast('Ledger exported as CSV.', 'success');
    });

    // My Sessions: Cancel & Rate
    document.getElementById('sessionsList').addEventListener('click', function (e) {
      var cancelBtn = e.target.closest('[data-cancel-booking]');
      if (cancelBtn) {
        var bookingId = cancelBtn.getAttribute('data-cancel-booking');
        var preview = Rules.previewCancelRefund(state, {
          memberId: state.currentMemberId,
          bookingId: bookingId
        });

        if (!preview.ok) {
          UI.showToast(preview.message, 'error');
          return;
        }

        var info = preview.data;
        openActionConfirm({
          title: 'Cancel Session?',
          bodyHtml:
            '<p>You are about to cancel <strong>' +
            UI.escapeHtml(info.offer ? info.offer.title : bookingId) +
            '</strong> (<span class="mono">' +
            UI.escapeHtml(bookingId) +
            '</span>).</p>' +
            '<div class="confirm-details">' +
              '<div class="confirm-row"><span>Original Cost</span><strong>' + info.cost + ' credit' + (info.cost === 1 ? '' : 's') + '</strong></div>' +
              '<div class="confirm-row"><span>Refund Policy</span><strong>' + (info.fullRefund ? '≥ 2 hours left (100%)' : '< 2 hours left (50% rounded down)') + '</strong></div>' +
              '<div class="confirm-row"><span>Refund Amount</span><strong class="amount-pos">+' + info.refund + ' credit' + (info.refund === 1 ? '' : 's') + '</strong></div>' +
            '</div>',
          confirmLabel: 'Confirm Cancellation',
          confirmClass: 'btn-danger',
          onConfirm: function () {
            var res = Rules.cancelBooking(state, {
              memberId: state.currentMemberId,
              bookingId: bookingId
            });
            if (res.ok) {
              saveAndRender();
              UI.showToast(res.message, 'success');
            } else {
              UI.showToast(res.message, 'error');
            }
          }
        });
        return;
      }

      var rateBtn = e.target.closest('[data-rate-booking]');
      if (rateBtn) {
        var rBookingId = rateBtn.getAttribute('data-rate-booking');
        var rValue = Number(rateBtn.getAttribute('data-rate-value'));
        var rateRes = Rules.rateBooking(state, {
          memberId: state.currentMemberId,
          bookingId: rBookingId,
          rating: rValue
        });
        if (rateRes.ok) {
          saveAndRender();
          UI.showToast(rateRes.message, 'success');
        } else {
          UI.showToast(rateRes.message, 'error');
        }
      }
    });

    // Mentor Desk: Add Slot Row & Create Offer Form
    document.getElementById('addSlotRowBtn').addEventListener('click', function () {
      var inputs = document.querySelectorAll('.slot-datetime-input');
      var base = Date.now() + (inputs.length + 1) * 24 * 60 * 60 * 1000;
      var rounded = Math.ceil(base / (30 * 60 * 1000)) * (30 * 60 * 1000);
      addSlotInputRow(toLocalDatetimeInputValue(rounded));
    });

    document.getElementById('createOfferForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = document.getElementById('offerTitle').value;
      var category = document.getElementById('offerCategory').value;
      var level = document.getElementById('offerLevel').value;
      var durationMin = document.getElementById('offerDuration').value;
      var cost = document.getElementById('offerCost').value;

      var slotInputs = document.querySelectorAll('.slot-datetime-input');
      var slotTimes = [];
      for (var i = 0; i < slotInputs.length; i++) {
        var val = slotInputs[i].value;
        slotTimes.push(val ? new Date(val).getTime() : NaN);
      }

      var res = Rules.createOffer(state, {
        mentorId: state.currentMemberId,
        title: title,
        category: category,
        level: level,
        durationMin: durationMin,
        cost: cost,
        slotTimes: slotTimes
      });

      if (!res.ok) {
        UI.showOfferFormErrors(res.data && res.data.fieldErrors);
        UI.showToast(res.message, 'error');
        return;
      }

      UI.clearOfferFormErrors();
      document.getElementById('createOfferForm').reset();
      document.getElementById('offerDuration').value = '60';
      document.getElementById('offerCost').value = '3';
      seedInitialSlotRow();
      saveAndRender();
      UI.showToast(res.message, 'success');
    });

    // Mentor Desk: Mark Completed
    document.getElementById('mentorBookingsWrap').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-complete-booking]');
      if (!btn) return;
      var bookingId = btn.getAttribute('data-complete-booking');
      var res = Rules.completeBooking(state, {
        memberId: state.currentMemberId,
        bookingId: bookingId
      });
      if (res.ok) {
        saveAndRender();
        UI.showToast(res.message, 'success');
      } else {
        UI.showToast(res.message, 'error');
      }
    });

    // Demo Tools: move Booked session start time to 5 minutes ago
    document.getElementById('simulatePastBtn').addEventListener('click', function () {
      var bookingId = document.getElementById('demoBookingSelect').value;
      var res = Rules.simulateBookingStartInPast(state, { bookingId: bookingId });
      if (res.ok) {
        saveAndRender();
        UI.showToast(res.message, 'success');
      } else {
        UI.showToast(res.message, 'error');
      }
    });

    // Demo Sign In / Sign Up Modal
    function setAuthError(msg) {
      var errEl = document.getElementById('authModalError');
      if (!msg) {
        errEl.hidden = true;
        errEl.textContent = '';
      } else {
        errEl.hidden = false;
        errEl.textContent = msg;
      }
    }

    function switchAuthTab(mode) {
      setAuthError('');
      document.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
        var active = btn.getAttribute('data-auth-tab') === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      document.getElementById('authPanelSignIn').hidden = mode !== 'signin';
      document.getElementById('authPanelSignUp').hidden = mode !== 'signup';
    }

    function renderAuthQuickList() {
      var listEl = document.getElementById('authQuickList');
      listEl.innerHTML = state.members
        .map(function (m) {
          var isCurrent = m.id === state.currentMemberId;
          var bal = Rules.getMemberBalance(state, m.id);
          return (
            '<button type="button" class="btn btn-sm ' +
            (isCurrent ? 'btn-primary' : 'btn-secondary') +
            '" data-quick-signin="' +
            UI.escapeHtml(m.id) +
            '">' +
            UI.escapeHtml(m.name) +
            ' (' +
            bal +
            ' cr)</button>'
          );
        })
        .join('');
    }

    document.getElementById('openAuthModalBtn').addEventListener('click', function () {
      switchAuthTab('signin');
      renderAuthQuickList();
      document.getElementById('demoSignInForm').reset();
      document.getElementById('signInPassword').value = 'demo1234';
      document.getElementById('demoSignUpForm').reset();
      openModal('authModal');
    });

    document.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchAuthTab(btn.getAttribute('data-auth-tab'));
      });
    });

    document.getElementById('authQuickList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-quick-signin]');
      if (!btn) return;
      var res = Rules.signInMember(state, { identifier: btn.getAttribute('data-quick-signin') });
      if (res.ok) {
        closeModal('authModal');
        saveAndRender();
        UI.showToast(res.message, 'success');
      } else {
        setAuthError(res.message);
      }
    });

    document.getElementById('demoSignInForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var identifier = document.getElementById('signInIdentifier').value;
      var res = Rules.signInMember(state, { identifier: identifier });
      if (!res.ok) {
        setAuthError(res.message);
        UI.showToast(res.message, 'error');
        return;
      }
      closeModal('authModal');
      saveAndRender();
      UI.showToast(res.message, 'success');
    });

    document.getElementById('demoSignUpForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('signUpName').value;
      var email = document.getElementById('signUpEmail').value;
      var res = Rules.signUpMember(state, { name: name, email: email });
      if (!res.ok) {
        setAuthError(res.message);
        UI.showToast(res.message, 'error');
        return;
      }
      closeModal('authModal');
      saveAndRender();
      UI.showToast(res.message, 'success');
    });

    // Generic modal close & confirm handlers
    document.getElementById('actionConfirmOkBtn').addEventListener('click', function () {
      var fn = pendingConfirmAction;
      closeModal('actionConfirmModal');
      if (typeof fn === 'function') fn();
    });

    document.addEventListener('click', function (e) {
      var closeTarget = e.target.closest('[data-close-modal]');
      if (closeTarget) {
        closeModal(closeTarget.getAttribute('data-close-modal'));
        return;
      }
      if (e.target.classList.contains('modal-backdrop') && e.target.id) {
        closeModal(e.target.id);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        ['slotModal', 'confirmBookingModal', 'actionConfirmModal', 'authModal'].forEach(closeModal);
      }
    });

    // Initial render
    renderFilterOptionsAndSlotRow();
    renderAll();

    function renderFilterOptionsAndSlotRow() {
      UI.renderFilterOptions();
      seedInitialSlotRow();
    }
  }

  document.addEventListener('DOMContentLoaded', initApp);
})(window);
