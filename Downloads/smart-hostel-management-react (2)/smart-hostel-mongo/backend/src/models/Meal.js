const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

const mealSchema = new mongoose.Schema({
  meal_date: { type: String, required: true }, // YYYY-MM-DD
  meal_type: { type: String, required: true }, // breakfast / lunch / snacks / dinner
  menu: { type: String, default: '' },
});
mealSchema.index({ meal_date: 1, meal_type: 1 }, { unique: true });
applyIdTransform(mealSchema);
const Meal = mongoose.model('Meal', mealSchema);

const attendanceSchema = new mongoose.Schema({
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  meal_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Meal', required: true },
  opted_in: { type: Boolean, default: true },
  created_at: { type: Date, default: Date.now },
});
attendanceSchema.index({ student_id: 1, meal_id: 1 }, { unique: true });
applyIdTransform(attendanceSchema);
const MealAttendance = mongoose.model('MealAttendance', attendanceSchema);

module.exports = { Meal, MealAttendance };
