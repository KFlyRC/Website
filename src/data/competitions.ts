import competitionData from '../content/competitions.json';

export type CompetitionKind = '赛事' | '里程碑';
export type CompetitionLevel = '国家级' | '校级' | '队内';
export type CompetitionStatus = '已参赛' | '已完成' | '目标';

export type Competition = {
  year: number;
  date: string;
  kind: CompetitionKind;
  level: CompetitionLevel;
  status: CompetitionStatus;
  name: string;
  short: string;
  tasks: string[];
  note: string;
};

// 数据源：src/content/competitions.json（由 /cms 可视化编辑器维护）
export const competitions = competitionData as Competition[];

export const competitionYears = [...new Set(competitions.map((c) => c.year))].sort(
  (a, b) => b - a,
);

export const competitionsByYear = competitions.reduce<Record<number, Competition[]>>(
  (acc, item) => {
    (acc[item.year] ??= []).push(item);
    return acc;
  },
  {},
);
