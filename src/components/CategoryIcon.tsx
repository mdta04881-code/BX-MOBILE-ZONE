import React from 'react';
import {
  Clock,
  Coins,
  Cpu,
  FileCode2,
  Folder,
  HardDriveDownload,
  Headphones,
  KeyRound,
  Laptop,
  SearchCheck,
  Smartphone,
  Sparkles,
  TabletSmartphone,
  Wrench,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Headphones,
  SearchCheck,
  Smartphone,
  Clock,
  KeyRound,
  Coins,
  Cpu,
  Wrench,
  FileCode2,
  HardDriveDownload,
  TabletSmartphone,
  Laptop,
  Sparkles,
  Folder,
};

export function CategoryIcon({ name, className = 'w-5 h-5' }: { name?: string; className?: string }) {
  const Icon = (name && ICON_MAP[name]) || Folder;
  return <Icon className={className} />;
}
