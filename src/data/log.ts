import logData from '../content/log.json';

export type LogTag = '试飞' | '研发' | '组织' | '活动' | '设备' | '其他';

export type LogEntry = {
  date: string;
  text: string;
  tag: LogTag;
  milestone?: boolean;
};

// 数据源：src/content/log.json（由 /cms 可视化编辑器维护）
export const log = logData as LogEntry[];

export const logByMonth = log.reduce<Record<string, LogEntry[]>>((acc, entry) => {
  const key = entry.date.slice(0, 7);
  (acc[key] ??= []).push(entry);
  return acc;
}, {});

export const logMonths = Object.keys(logByMonth).sort((a, b) => b.localeCompare(a));

export const milestones = log.filter((e) => e.milestone);
