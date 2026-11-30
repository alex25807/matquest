/**
 * Одноразовая проверка банка: индексы вариантов, целые неотрицательные ответы генераторов.
 * Запуск: npx --yes tsx scripts/check-task-bank.ts
 */
import {
  advancedQuestions,
  figureQuestions,
  questQuestions,
  testQuestions,
} from '../src/data/questions.ts';
import { getPuzzlesByCategory, puzzles } from '../src/data/puzzles.ts';
import { generateAreaQuestion } from '../src/data/generators/area.ts';
import { generateDivisionQuestion } from '../src/data/generators/division.ts';
import { generateFractionsQuestion } from '../src/data/generators/fractions.ts';
import { generateMeasuresQuestion } from '../src/data/generators/measures.ts';
import { generateMotionQuestion } from '../src/data/generators/motion.ts';
import { generateMultiplicationQuestion } from '../src/data/generators/multiplication.ts';
import { Question, Theme, Tier, TopicId } from '../src/types.ts';

const errors: string[] = [];

function checkBank(name: string, items: Question[]): void {
  const ids = new Set<string>();
  for (const q of items) {
    if (!q.id) errors.push(`${name}: пустой id`);
    if (ids.has(q.id)) errors.push(`${name}: дубль id ${q.id}`);
    ids.add(q.id);
    if (!Array.isArray(q.options) || q.options.length < 2) {
      errors.push(`${name} ${q.id}: мало вариантов`);
      continue;
    }
    if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length) {
      errors.push(`${name} ${q.id}: индекс correct=${q.correct} вне 0..${q.options.length - 1}`);
    }
    if (new Set(q.options).size !== q.options.length) {
      errors.push(`${name} ${q.id}: повторяющиеся варианты`);
    }
  }
}

checkBank('testQuestions', testQuestions);
checkBank('figureQuestions', figureQuestions);
checkBank('advancedQuestions', advancedQuestions);
checkBank('puzzles', puzzles);
for (const [level, qs] of Object.entries(questQuestions)) {
  checkBank(`questQuestions[${level}]`, qs);
}

const grade4Pool = testQuestions.filter((q) => q.level >= 3);
if (grade4Pool.length < 40) {
  errors.push(`для 4 класса (level>=3) мало вопросов: ${grade4Pool.length}`);
}

const categories = [
  'logic_riddle',
  'number_puzzle',
  'spatial',
  'lateral',
  'trick',
  'visual',
  'wits',
];
for (const cat of categories) {
  const got = getPuzzlesByCategory(cat, 10, 5);
  if (got.length === 0) errors.push(`getPuzzlesByCategory(${cat}) пусто`);
}

const NEW_TEMPLATE_IDS = [
  'round_zeros',
  'tens_ones',
  'rows_times',
  'harvest_rest',
  'parts_scale',
  'packs_plus',
  'both_boxes',
  'share_story',
  'packs_exact',
  'harvest_trips',
  'unknown_groups',
  'mass_boxes',
  'shop_change',
  'onion_rest',
  'sew_increase',
  'work_together',
  'walk_s',
  'two_days_more',
  'catch_up',
  'avg_two_parts',
  'remaining_new_speed',
  'hours_left',
  'slices_left',
  'rest_after_unit',
  'hour_fraction',
  'named_share',
  'left_after_share',
  'two_shares_rest',
  'whole_from_rest',
  'rect_p_easy',
  'square_tiles',
  'ribbon_p',
  'two_plots',
  'square_path',
  'p_from_s_side',
  'how_many_squares',
  't3_clock_add',
  't3_weeks_days',
  't4_lessons_breaks',
  't3_cm_to_mm',
  't3_m_dm',
  't4_two_tapes',
  't3_tonne_rest',
  't3_t_to_kg',
  't4_trucks',
  't3_n_sotka',
  't4_ha_split',
  'times_more_diff',
  'width_times_extra',
  'two_pace_book',
  'plant_rest',
  'unused_kit',
  'sold_boxes',
  'daily_norm_days',
  'together_hauls',
  'two_machines_fuel',
  'speed_diff_same',
  'opposite_find_t',
  'meet_min',
  'meet_ratio',
  'heli_times_car',
  'whole_from_unit_named',
  'used_three_quarters_left',
  'tenth_plus_new',
  'two_prices_third',
  'three_shares_rest',
  'rect_times_side',
  'rooms_chain',
  'sotka_garden',
  'two_squares_rect',
  't3_years_to_centuries',
  't4_daily_kg_days',
  't3_two_stops',
  't4_cm_mm_side',
  't3_to_tonnes',
  't4_load_items',
  't3_fifth_ha',
  't4_sotka_rect',
  'decimal_tenths',
  'mixed_wholes',
  'sum_to_one',
  'decimal_of_number',
  'mixed_to_improper',
  'decimal_add_tenths',
  'decimal_hundredths_of',
  'mixed_add_whole',
  'improper_wholes',
  'unlike_sum_whole',
  'mixed_sub_wholes',
  'decimal_how_many_tenths',
  'right_angle_deg',
  'triangle_p',
  'triangle_s',
  'circle_s',
  'parallelogram_s',
  'adjacent_angle',
  'trapezoid_s',
  'rhombus_s',
  'box_volume',
  'circle_p',
  'circle_from_s',
  'triangle_find_h',
  'cube_volume',
  'parallelogram_p',
  't2_minute_hand_deg',
  't2_hour_hand_deg',
  't3_clock_hands',
  't3_minute_from_12',
  't4_hour_hand_full',
  't4_minutes_for_deg',
  't1_l_ml',
  't1_n_l_ml',
  't1_dm3_l',
  't2_l_ml',
  't2_ml_to_l',
  't2_m3_dm3',
  't3_volume_diff',
  't3_box_cm3',
  't3_m3_l',
  't4_fill_cups',
  't4_m3_plus_l',
];

const seen = new Set<string>();
const themes: Theme[] = ['minecraft', 'space', 'spiderman', 'dragon'];
const tiers: Tier[] = [1, 2, 3, 4];
const SAMPLES = 400;

function record(q: { answer: number; templateId: string; text: string; topic: TopicId; tier: Tier }): void {
  seen.add(q.templateId);
  if (!Number.isInteger(q.answer) || q.answer < 0) {
    errors.push(`${q.topic} t${q.tier} ${q.templateId}: ответ ${q.answer} не неотрицательное целое (${q.text})`);
  }
  if (!Number.isFinite(q.answer)) {
    errors.push(`${q.topic} t${q.tier} ${q.templateId}: ответ не конечный`);
  }
}

for (const tier of tiers) {
  let seq = null as ReturnType<typeof generateMultiplicationQuestion>['sequential'];
  let measures = { nextKind: 0 };
  for (let i = 0; i < SAMPLES; i++) {
    const theme = themes[i % themes.length];
    const mul = generateMultiplicationQuestion(tier, null, theme, seq);
    seq = mul.sequential;
    record(mul.question);
    record(generateDivisionQuestion(tier, null, theme));
    record(generateMotionQuestion(tier, null, theme));
    record(generateFractionsQuestion(tier, null, theme));
    record(generateAreaQuestion(tier, null, theme));
    const m = generateMeasuresQuestion(tier, null, measures);
    measures = m.measures;
    record(m.question);
  }
}

const missingNew = NEW_TEMPLATE_IDS.filter((id) => !seen.has(id));
if (missingNew.length) {
  errors.push(`новые templateId не выпали за ${SAMPLES} выборок на тир: ${missingNew.join(', ')}`);
}

{
  let drill = { nextKind: 0 };
  const cycle: number[] = [];
  for (let i = 0; i < 8; i++) {
    const m = generateMeasuresQuestion(1, null, drill);
    drill = m.measures;
    cycle.push(drill.nextKind);
  }
  const expected = [1, 2, 3, 0, 1, 2, 3, 0];
  if (cycle.some((k, i) => k !== expected[i])) {
    errors.push(`цикл величин сломан: ${cycle.join('→')}, ждали ${expected.join('→')}`);
  }
}

console.log(`testQuestions: ${testQuestions.length} (level>=3: ${grade4Pool.length})`);
console.log(`advancedQuestions: ${advancedQuestions.length}`);
console.log(`figureQuestions: ${figureQuestions.length}`);
console.log(`puzzles: ${puzzles.length}`);
console.log(`уникальных templateId в выборке: ${seen.size}`);
console.log(`новых templateId найдено: ${NEW_TEMPLATE_IDS.length - missingNew.length}/${NEW_TEMPLATE_IDS.length}`);

if (errors.length) {
  console.error(`ОШИБКИ (${errors.length}):`);
  for (const e of errors.slice(0, 40)) console.error(' -', e);
  if (errors.length > 40) console.error(` ... ещё ${errors.length - 40}`);
  process.exit(1);
}

console.log('проверка банка: ок');
