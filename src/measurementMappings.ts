// Default measurement fields per order type — the field key plus its display label, in the
// app's built-in order. A boutique can reorder these (saved as a list of keys per order type);
// this file supplies the labels and the fallback sequence. Keys must match the measurement
// apps' keys exactly (nupurdb_android MeasurementMappings.kt / nds-frontend-measurements).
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
}

/**
 * Merge a boutique's saved order (a list of field keys) over the built-in default for an
 * order type. Saved keys are honored first, in their saved sequence; any default field the
 * saved order doesn't mention is appended in default order (so a field added to the app
 * later still shows up), and saved keys no longer in the default are dropped. Returns
 * [key, label] pairs ready to render.
 */
export function mergeOrder(orderTypeName: string, savedOrder: string[]): [string, string][] {
  const def = MEASUREMENT_MAPPINGS[orderTypeName] ?? []
  const labelByKey = new Map(def.map(([k, l]) => [k, l]))
  const seen = new Set<string>()
  const result: [string, string][] = []
  for (const k of savedOrder) {
    const label = labelByKey.get(k)
    if (label !== undefined && !seen.has(k)) {
      result.push([k, label])
      seen.add(k)
    }
  }
  for (const [k, label] of def) {
    if (!seen.has(k)) {
      result.push([k, label])
      seen.add(k)
    }
  }
  return result
}
