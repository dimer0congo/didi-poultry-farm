"use client";

import { AlertTriangle, Info, ShieldAlert, CheckCircle2 } from "lucide-react";
import { type SmartAlert } from "@/lib/insights";

interface SmartAlertsProps {
  alerts: SmartAlert[];
}

export function SmartAlerts({ alerts }: SmartAlertsProps) {
  if (alerts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center bg-gray-50 rounded-xl border border-gray-100">
        <CheckCircle2 className="w-8 h-8 text-green-500 mb-2" />
        <h3 className="text-sm font-medium text-gray-900">All Systems Normal</h3>
        <p className="text-xs text-gray-500 mt-1">No anomalies detected in your farm.</p>
      </div>
    );
  }

  const getAlertIcon = (type: SmartAlert["type"]) => {
    switch (type) {
      case "danger": return <ShieldAlert className="w-5 h-5 text-red-600" />;
      case "warning": return <AlertTriangle className="w-5 h-5 text-amber-600" />;
      case "info": return <Info className="w-5 h-5 text-blue-600" />;
      case "success": return <CheckCircle2 className="w-5 h-5 text-green-600" />;
    }
  };

  const getAlertStyle = (type: SmartAlert["type"]) => {
    switch (type) {
      case "danger": return "bg-red-50 border-red-100";
      case "warning": return "bg-amber-50 border-amber-100";
      case "info": return "bg-blue-50 border-blue-100";
      case "success": return "bg-green-50 border-green-100";
    }
  };

  return (
    <div className="space-y-3">
      {alerts.map((alert) => (
        <div 
          key={alert.id}
          className={`flex gap-3 p-4 rounded-xl border ${getAlertStyle(alert.type)}`}
        >
          <div className="shrink-0 mt-0.5">
            {getAlertIcon(alert.type)}
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-900">{alert.title}</h4>
            <p className="text-sm text-gray-700 mt-0.5 leading-relaxed">
              {alert.message}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
