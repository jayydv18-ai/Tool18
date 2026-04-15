import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '../lib/utils';

interface Step {
  id: number;
  name: string;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: number;
}

export default function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-center w-full mb-12">
      <div className="flex items-center space-x-4">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300",
                  currentStep > step.id
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : currentStep === step.id
                    ? "bg-elegant-primary border-elegant-primary text-white shadow-[0_0_15px_rgba(124,77,255,0.5)]"
                    : "bg-white/5 border-elegant-border text-elegant-text-dim"
                )}
              >
                {currentStep > step.id ? (
                  <Check className="w-6 h-6" />
                ) : (
                  <span className="font-bold">{step.id}</span>
                )}
              </div>
              <span
                className={cn(
                  "mt-2 text-xs font-bold uppercase tracking-widest",
                  currentStep >= step.id ? "text-white" : "text-elegant-text-dim"
                )}
              >
                {step.name}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={cn(
                  "h-0.5 w-12 md:w-24 -mt-6 transition-all duration-300",
                  currentStep > step.id ? "bg-emerald-500" : "bg-elegant-border"
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
