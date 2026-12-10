import mongoose from "mongoose";

// soft delete: a document with deleted_at set is hidden from every query
// unless the filter says { paranoid: false } (same idea as the user model)
export const softDeletePlugin = (schema: mongoose.Schema) => {
  schema.pre(
    [
      "find",
      "findOne",
      "countDocuments",
      "updateOne",
      "updateMany",
      "findOneAndUpdate",
      "findOneAndDelete",
    ],
    function () {
      const { paranoid, ...filter } = this.getFilter() as Record<string, any>;
      if (paranoid === false || "deleted_at" in filter) {
        this.setQuery(filter);
      } else {
        this.setQuery({ ...filter, deleted_at: null });
      }
    },
  );
};
