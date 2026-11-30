import aircraftData from '../content/aircraft.json';

export type AircraftCategory = '固定翼' | '飞翼' | '多旋翼';

export type Spec = {
  label: string;
  value: string;
  note?: string;
};

export type Aircraft = {
  slug: string;
  code: string;
  name: string;
  nameEn: string;
  category: AircraftCategory;
  role: string;
  status: '在役' | '测试中' | '已损失' | '方案中';
  year: number;
  tagline: string;
  summary: string;
  art: 'fixed' | 'racer' | 'multi' | 'flying-wing' | 'glider' | 'ornithopter';
  hue: number;
  specs: Spec[];
  highlights: { title: string; text: string }[];
  story: string[];
  flightLog: { label: string; value: string }[];
};

export const categories: AircraftCategory[] = ['固定翼', '飞翼', '多旋翼'];

// 数据源：src/content/aircraft.json（由 /cms 可视化编辑器维护）
export const aircrafts = aircraftData as Aircraft[];

export const getAircraft = (slug: string) => aircrafts.find((a) => a.slug === slug);
