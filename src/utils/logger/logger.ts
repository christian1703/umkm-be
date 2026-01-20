import log4js from "log4js";

log4js.configure({
  appenders: {
    console: {
      type: "console",
    },
    app: {
      type: "file",
      filename: "logs/app.log",
      maxLogSize: 10485760, // 10MB
      backups: 3,
      compress: true,
    },
    error: {
      type: "file",
      filename: "logs/errors.log",
      maxLogSize: 10485760,
      backups: 3,
      compress: true,
    },
    errorFilter: {
      type: "logLevelFilter",
      appender: "error",
      level: "error",
    },
  },
  categories: {
    default: {
      appenders: ["console", "app", "errorFilter"],
      level: "debug",
    },
    database: {
      appenders: ["console", "app", "errorFilter"],
      level: "info",
    },
    http: {
      appenders: ["console", "app"],
      level: "info",
    },
  },
});

export const logger = log4js.getLogger();
export const dbLogger = log4js.getLogger("database");
export const httpLogger = log4js.getLogger("http")