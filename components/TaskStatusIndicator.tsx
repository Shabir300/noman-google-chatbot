import React from 'react';

interface TaskStatusIndicatorProps {
  activeTaskCount: number;
}

export const TaskStatusIndicator: React.FC<TaskStatusIndicatorProps> = ({ activeTaskCount }) => {
  if (activeTaskCount === 0) {
    return null;
  }

  return (
    <div 
        className="bg-slate-700 text-white rounded-full p-3 shadow-lg flex items-center gap-2 transition-opacity duration-300 animate-pulse"
        aria-label={`${activeTaskCount} tasks in progress`}
        title={`${activeTaskCount} tasks in progress`}
    >
      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-slate-100"></div>
      <span className="font-bold text-base">{activeTaskCount}</span>
    </div>
  );
};
