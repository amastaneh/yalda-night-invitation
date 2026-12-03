// Fictional test data only. Never import a production guest roster into tests.
const families = Array.from({ length: 8 }, (_, index) => ({
  slug: String(900001 + index),
  legacyId: 1001 + index,
  name: `خانوادهٔ آزمایشی ${index + 1}`,
  members: Array.from(
    { length: index === 2 ? 1 : index === 3 ? 3 : 2 },
    (_, member) => `مهمان آزمایشی ${index + 1}-${member + 1}`,
  ),
}));
export default families;
