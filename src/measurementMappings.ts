export const SLEEVE_TYPES = new Set(['Blouse', 'Kurti', 'Kurta Pant', 'Full Dress', 'Frock', 'Skirt Top']);

export const MEASUREMENT_MAPPINGS: Record<string, [string, string][]> = {
  Blouse: [
    ['full_shoulder', 'Shoulder'],
    ['neck_round', 'Neck Round'],
    ['arm_hole', 'Arm Hole'],
    ['upper_chest_round', 'Upper Chest'],
    ['chest_round', 'Chest'],
    ['waist_round', 'Waist'],
    ['shoulder_to_apex', 'Sh to Apex'],
    ['shoulder_to_below_chest', 'Sh to Below Chest'],
    ['blouse_front_length', 'Blouse Front Length'],
    ['apex_to_apex', 'Apex to Apex'],
    ['blouse_back_length', 'Blouse Back Length'],
    ['front_neck_deep', 'Front Neck Deep'],
    ['back_neck_deep', 'Back Neck Deep'],
    ['ready_shoulder', 'Ready Shoulder'],
    ['off_shoulder_round', 'Off Sh Round'],
  ],
  Kurti: [
    ['full_shoulder', 'Shoulder'],
    ['neck_round', 'Neck Round'],
    ['arm_hole', 'Arm Hole'],
    ['upper_chest_round', 'Upper Chest'],
    ['chest_round', 'Chest'],
    ['waist_round', 'Waist'],
    ['shoulder_to_apex', 'Shoulder to Apex'],
    ['apex_to_apex', 'Apex to Apex'],
    ['shoulder_to_below_chest', 'Sh to Below Chest'],
    ['shoulder_to_waist', 'Sh to Waist'],
    ['hip_round', 'Hip Round'],
    ['kurta_length', 'Kurta Length'],
    ['shoulder_to_side_cut_length', 'Sh to Side Cut Length'],
    ['shoulder_to_side_cut_round', 'Sh to Side Cut Round'],
    ['ready_shoulder', 'Ready Shoulder'],
    ['front_neck_deep', 'Front Neck Deep'],
    ['back_neck_deep', 'Back Neck Deep'],
    ['head_round', 'Head Round'],
  ],
  Pant: [
    ['pant_waist_round', 'Pant Waist Round'],
    ['hip_round', 'Hip Round'],
    ['thigh_round', 'Thigh Round'],
    ['knee_round', 'Knee Round'],
    ['bottom_round', 'Bottom Round'],
    ['pant_length', 'Pant Length'],
  ],
  'Kurta Pant': [
    ['full_shoulder', 'Shoulder'],
    ['neck_round', 'Neck Round'],
    ['arm_hole', 'Arm Hole'],
    ['upper_chest_round', 'Upper Chest'],
    ['chest_round', 'Chest'],
    ['waist_round', 'Waist'],
    ['shoulder_to_apex', 'Shoulder to Apex'],
    ['apex_to_apex', 'Apex to Apex'],
    ['shoulder_to_below_chest', 'Sh to Below Chest'],
    ['shoulder_to_waist', 'Sh to Waist'],
    ['shoulder_to_side_cut_length', 'Sh to Side Cut Length'],
    ['shoulder_to_side_cut_round', 'Sh to Side Cut Round'],
    ['kurta_length', 'Kurta Length'],
    ['front_neck_deep', 'Front Neck Deep'],
    ['back_neck_deep', 'Back Neck Deep'],
    ['ready_shoulder', 'Ready Shoulder'],
    ['pant_waist_round', 'Pant Waist Round'],
    ['hip_round', 'Hip Round'],
    ['thigh_round', 'Thigh Round'],
    ['knee_round', 'Knee Round'],
    ['bottom_round', 'Bottom Round'],
    ['pant_length', 'Pant Length'],
  ],
  'Full Dress': [
    ['full_shoulder', 'Shoulder'],
    ['neck_round', 'Neck Round'],
    ['arm_hole', 'Arm Hole'],
    ['upper_chest_round', 'Upper Chest'],
    ['chest_round', 'Chest'],
    ['waist_round', 'Waist'],
    ['shoulder_to_apex', 'Shoulder to Apex'],
    ['apex_to_apex', 'Apex to Apex'],
    ['shoulder_to_below_chest', 'Sh to Below Chest'],
    ['top_part_length', 'Top Part Length'],
    ['blouse_front_length', 'Blouse Front Length'],
    ['blouse_back_length', 'Blouse Back Length'],
    ['front_neck_deep', 'Front Neck Deep'],
    ['back_neck_deep', 'Back Neck Deep'],
    ['ready_shoulder', 'Ready Shoulder'],
    ['off_shoulder_round', 'Off Shoulder Round'],
    ['pant_waist_round', 'Pant Waist Round'],
    ['hip_round', 'Hip Round'],
    ['thigh_round', 'Thigh Round'],
    ['knee_round', 'Knee Round'],
    ['pant_length', 'Pant Length'],
    ['bottom_round', 'Bottom Round'],
    ['lehenga_length', 'Lehenga Length'],
    ['total_length', 'Total Length'],
  ],
  Frock: [
    ['full_shoulder', 'Shoulder'],
    ['neck_round', 'Neck Round'],
    ['arm_hole', 'Arm Hole'],
    ['upper_chest_round', 'Upper Chest'],
    ['chest_round', 'Chest'],
    ['waist_round', 'Waist'],
    ['shoulder_to_apex', 'Shoulder to Apex'],
    ['apex_to_apex', 'Apex to Apex'],
    ['shoulder_to_below_chest', 'Sh to Below Chest'],
    ['top_part_length', 'Top Part Length'],
    ['front_neck_deep', 'Front Neck Deep'],
    ['back_neck_deep', 'Back Neck Deep'],
    ['ready_shoulder', 'Ready Shoulder'],
    ['off_shoulder_round', 'Off Shoulder Round'],
    ['pant_waist_round', 'Pant Waist Round'],
    ['hip_round', 'Hip Round'],
    ['thigh_round', 'Thigh Round'],
    ['knee_round', 'Knee Round'],
    ['total_length', 'Total Length'],
    ['bottom_round', 'Bottom Round'],
    ['lehenga_length', 'Lehenga Length'],
  ],
  'Skirt Top': [
    ['full_shoulder', 'Shoulder'],
    ['neck_round', 'Neck Round'],
    ['arm_hole', 'Arm Hole'],
    ['upper_chest_round', 'Upper Chest'],
    ['chest_round', 'Chest'],
    ['waist_round', 'Waist'],
    ['shoulder_to_apex', 'Shoulder to Apex'],
    ['apex_to_apex', 'Apex to Apex'],
    ['shoulder_to_below_chest', 'Sh to Below Chest'],
    ['blouse_front_length', 'Blouse Front Length'],
    ['blouse_back_length', 'Blouse Back Length'],
    ['top_part_length', 'Top Part Length'],
    ['front_neck_deep', 'Front Neck Deep'],
    ['back_neck_deep', 'Back Neck Deep'],
    ['ready_shoulder', 'Ready Shoulder'],
    ['off_shoulder_round', 'Off Shoulder Round'],
    ['pant_waist_round', 'Pant Waist Round'],
    ['hip_round', 'Hip Round'],
    ['total_length', 'Total Length'],
    ['lehenga_length', 'Lehenga Length'],
  ],
};

/**
 * Apply a boutique's saved measurement sequence (a list of field keys) to an order type's
 * built-in fields. Saved keys come first in their saved order; any default field the saved
 * order omits is appended in default order (so new fields still appear); saved keys no longer
 * in the default are dropped. An empty savedOrder yields the plain default. Returns [key,label].
 */
export function mergeOrder(orderTypeName: string, savedOrder: string[]): [string, string][] {
  const def = MEASUREMENT_MAPPINGS[orderTypeName] ?? [];
  const labelByKey = new Map(def.map(([k, l]) => [k, l]));
  const seen = new Set<string>();
  const result: [string, string][] = [];
  for (const k of savedOrder) {
    const label = labelByKey.get(k);
    if (label !== undefined && !seen.has(k)) {
      result.push([k, label]);
      seen.add(k);
    }
  }
  for (const [k, label] of def) {
    if (!seen.has(k)) {
      result.push([k, label]);
      seen.add(k);
    }
  }
  return result;
}

// Map snake_case field names to camelCase API keys
export const FIELD_TO_API_KEY: Record<string, string> = {
  full_shoulder: 'fullShoulder',
  neck_round: 'neckRound',
  arm_hole: 'armHole',
  upper_chest_round: 'upperChestRound',
  chest_round: 'chestRound',
  waist_round: 'waistRound',
  shoulder_to_apex: 'shoulderToApex',
  apex_to_apex: 'apexToApex',
  shoulder_to_below_chest: 'shoulderToBelowChest',
  blouse_front_length: 'blouseFrontLength',
  blouse_back_length: 'blouseBackLength',
  front_neck_deep: 'frontNeckDeep',
  back_neck_deep: 'backNeckDeep',
  ready_shoulder: 'readyShoulder',
  off_shoulder_round: 'offShoulderRound',
  pant_waist_round: 'pantWaistRound',
  hip_round: 'hipRound',
  thigh_round: 'thighRound',
  knee_round: 'kneeRound',
  total_length: 'totalLength',
  bottom_round: 'bottomRound',
  head_round: 'headRound',
  lehenga_length: 'lehengaLength',
  shoulder_to_side_cut_length: 'shoulderToSideCutLength',
  shoulder_to_side_cut_round: 'shoulderToSideCutRound',
  top_part_length: 'topPartLength',
  pant_length: 'pantLength',
  shoulder_to_waist: 'shoulderToWaist',
  kurta_length: 'kurtaLength',
};

// Reverse: camelCase API key -> snake_case field key (for prefilling forms)
export const API_KEY_TO_FIELD: Record<string, string> = Object.fromEntries(
  Object.entries(FIELD_TO_API_KEY).map(([snake, camel]) => [camel, snake])
);
