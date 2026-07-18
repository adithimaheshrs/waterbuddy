const fs = require('fs');
const path = require('path');

const DEFAULT_STATE = {
  intervalMinutes: 60,
  snoozeMinutes: 10,
  nextReminderAt: 0,
  paused: false,
  lastDrankAt: null,
};

class Store {
  constructor(userDataDir) {
    this.filePath = path.join(userDataDir, 'waterbuddy-state.json');
    this.state = this._load();
  }

  _load() {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      return { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_STATE, nextReminderAt: Date.now() + DEFAULT_STATE.intervalMinutes * 60000 };
    }
  }

  get(key) {
    return this.state[key];
  }

  set(partial) {
    this.state = { ...this.state, ...partial };
    this._save();
    return this.state;
  }

  _save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2));
    } catch (err) {
      console.error('waterbuddy: failed to persist state', err);
    }
  }
}

module.exports = { Store, DEFAULT_STATE };
