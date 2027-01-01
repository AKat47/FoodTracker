/**
 * Central Express error handler.
 * Any route that calls next(err) lands here.
 */
// eslint-disable-next-line no-unused-vars -- Express needs all four arguments
export function errorHandler(err, _req, res, _next) {
  console.error("[ERROR]", err.message);

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: "Validation failed", details: messages });
  }

  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    return res.status(400).json({ error: "Invalid entry ID" });
  }

  // Client errors keep their message; server errors (DB connection failures,
  // driver errors, bugs) get a generic one so internals are not leaked.
  const status = err.status || err.statusCode || 500;
  const message = status < 500 && err.message ? err.message : "Internal server error";
  res.status(status).json({ error: message });
}
