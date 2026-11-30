import siteData from '../content/site.json';
import { aircrafts } from './aircraft';
import { departments } from './members';
import { log } from './log';

export type NavItem = {
  label: string;
  en: string;
  href: string;
};

// 数据源：src/content/site.json（由 /cms 可视化编辑器维护）
export const site = siteData.site;
export const nav = siteData.nav as NavItem[];
export const keywords = siteData.keywords;

// 统计数字直接从内容数据计算，新增日志 / 机型 / 部门后自动跟着变
export const stats = [
  { target: site.founded, suffix: '', label: '成立年份', en: 'FOUNDED' },
  { target: aircrafts.length, suffix: '', label: '机型档案', en: 'AIRFRAMES' },
  { target: departments.length, suffix: '', label: '部门与小组', en: 'UNITS' },
  { target: log.length, suffix: '', label: '条试飞与会议记录', en: 'LOG ENTRIES' },
];
