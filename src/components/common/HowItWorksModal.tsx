import { CheckCircle2 } from 'lucide-react';
import { uk } from '../../i18n/uk';
import { Button } from './Button';
import { Modal } from './Modal';

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ open, onClose }: HowItWorksModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={uk.howItWorksModal.title}
      maxWidthClass="max-w-2xl"
    >
      <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-center font-medium text-amber-300">
          {uk.howItWorksModal.pipelineFlow}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-950 p-3.5 ring-1 ring-slate-800">
            <h4 className="mb-1.5 font-semibold text-white">
              {uk.howItWorksModal.step1Title}
            </h4>
            <p className="text-xs text-slate-400">{uk.howItWorksModal.step1Body}</p>
          </div>

          <div className="rounded-xl bg-slate-950 p-3.5 ring-1 ring-slate-800">
            <h4 className="mb-1.5 font-semibold text-white">
              {uk.howItWorksModal.step2Title}
            </h4>
            <p className="text-xs text-slate-400">{uk.howItWorksModal.step2Body}</p>
          </div>

          <div className="rounded-xl bg-slate-950 p-3.5 ring-1 ring-slate-800">
            <h4 className="mb-1.5 font-semibold text-white">
              {uk.howItWorksModal.step3Title}
            </h4>
            <p className="text-xs text-slate-400">{uk.howItWorksModal.step3Body}</p>
          </div>

          <div className="rounded-xl bg-slate-950 p-3.5 ring-1 ring-slate-800">
            <h4 className="mb-1.5 font-semibold text-white">
              {uk.howItWorksModal.step4Title}
            </h4>
            <p className="text-xs text-slate-400">{uk.howItWorksModal.step4Body}</p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>{uk.howItWorksModal.benchmarkTitle}</span>
          </div>
          <p className="text-xs text-slate-200">{uk.howItWorksModal.benchmarkBody}</p>
        </div>

        <div className="flex justify-end pt-1">
          <Button variant="primary" onClick={onClose}>
            {uk.howItWorksModal.close}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
