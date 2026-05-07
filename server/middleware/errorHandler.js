/**
 * Central Express error handler.
 * Any route that calls next(err) lands here.
 */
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

  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
}
