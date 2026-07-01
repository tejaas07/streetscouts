const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

const currentLevel = LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;

const timestamp = () => new Date().toISOString();

const write = (level, message, meta) => {
  if (LEVELS[level] > currentLevel) return;

  const line = `[${timestamp()}] [${level.toUpperCase()}] [charging-station-service] ${message}`;

  if (meta !== undefined) {
    console[level === "debug" ? "log" : level](line, meta);
  } else {
    console[level === "debug" ? "log" : level](line);
  }
};

const logger = {
  error: (message, meta) => write("error", message, meta),
  warn: (message, meta) => write("warn", message, meta),
  info: (message, meta) => write("info", message, meta),
  debug: (message, meta) => write("debug", message, meta),
};

export default logger;
