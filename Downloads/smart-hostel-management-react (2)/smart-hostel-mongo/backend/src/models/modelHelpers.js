// modelHelpers.js
//
// The frontend (and our earlier SQLite version) expects every record to
// have a plain `id` field. Mongoose gives documents an `_id` (an ObjectId,
// not a plain string) plus a `__v` version key. Rather than rewrite the
// frontend to know about ObjectIds, we attach this toJSON transform to
// every schema so `res.json(doc)` always outputs `id` as a string --
// the API "looks" the same to the frontend regardless of which database
// is behind it. This is the same idea as a DTO/serializer layer.
function applyIdTransform(schema) {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (doc, ret) => {
      ret.id = ret._id.toString();
      delete ret._id;
    },
  });
}

module.exports = { applyIdTransform };
