(function (global) {
  'use strict';

  var SkillSwap = (global.SkillSwap = global.SkillSwap || {});
  var STORAGE_KEY = 'skillswap_v1';
  var THEME_KEY = 'skillswap_theme_v1';
  var memoryFallbackState = null;
  var storageAvailableCache = null;

  function isValidState(obj) {
    return (
      obj &&
      typeof obj === 'object' &&
      Array.isArray(obj.members) &&
      Array.isArray(obj.offers) &&
      Array.isArray(obj.bookings) &&
      Array.isArray(obj.ledger) &&
      obj.members.length > 0
    );
  }

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (isValidState(parsed)) {
          storageAvailableCache = true;
          memoryFallbackState = cloneState(parsed);
          return parsed;
        }
      }
      storageAvailableCache = true;
    } catch (err) {
      storageAvailableCache = false;
      if (memoryFallbackState && isValidState(memoryFallbackState)) {
        return cloneState(memoryFallbackState);
      }
    }

    var fresh = SkillSwap.Seed.createSeedState();
    saveState(fresh);
    return fresh;
  }

  function saveState(state) {
    memoryFallbackState = cloneState(state);
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageAvailableCache = true;
      return true;
    } catch (err) {
      storageAvailableCache = false;
      return false;
    }
  }

  function resetState() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
      storageAvailableCache = true;
    } catch (err) {
      storageAvailableCache = false;
    }
    var fresh = SkillSwap.Seed.createSeedState();
    saveState(fresh);
    return fresh;
  }

  function loadTheme() {
    try {
      return global.localStorage.getItem(THEME_KEY) || 'light';
    } catch (err) {
      return 'light';
    }
  }

  function saveTheme(theme) {
    try {
      global.localStorage.setItem(THEME_KEY, theme);
      return true;
    } catch (err) {
      return false;
    }
  }

  function isStorageAvailable() {
    return storageAvailableCache !== false;
  }

  SkillSwap.Store = {
    STORAGE_KEY: STORAGE_KEY,
    loadState: loadState,
    saveState: saveState,
    resetState: resetState,
    loadTheme: loadTheme,
    saveTheme: saveTheme,
    isStorageAvailable: isStorageAvailable
  };
})(window);
