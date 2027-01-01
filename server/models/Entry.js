import mongoose from "mongoose";

// One line of a bill (from a scan, or edited by hand). The entry's `amount`
// stays the bill total, so tax and service charges are counted once.
const itemSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true, maxlength: 200 },
    quantity: { type: Number, default: 1, min: 0 },
    amount:   { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const entrySchema = new mongoose.Schema(
  {
    category: {
      type:     String,
      required: true,
      enum:     ["Eat Outside", "Buy Outside", "Order In"],
    },
    member: {
      type:      String,
      required:  true,
      trim:      true,
      maxlength: 50,
    },
    item: {
      type:      String,
      required:  true,
      trim:      true,
      maxlength: 200,
    },
    amount: {
      type:     Number,
      required: true,
      min:      0,
    },
    date: {
      type:     String,   // stored as "YYYY-MM-DD" for easy sorting
      required: true,
      match:    [/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"],
    },
    note: {
      type:      String,
      default:   "",
      trim:      true,
      maxlength: 1000,
    },
    items: {
      type:     [itemSchema],
      default:  [],
      validate: [(v) => v.length <= 100, "a bill can have at most 100 items"],
    },
  },
  {
    timestamps: true,   // createdAt + updatedAt
    toJSON: {
      // Expose _id as id so the frontend never needs to know about _id
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Index for common queries: all entries sorted newest first
entrySchema.index({ date: -1, createdAt: -1 });

export const Entry = mongoose.model("Entry", entrySchema);
