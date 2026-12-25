import { ProximityLegend } from "@/components/game/ProximityLegend";
import { Button } from "@/components/ui/Button";
import { Modal } from "./Modal";

// The same mark as the help button in the top bar, without the ledge, since
// this one is not a button.
const HELP_MARK = (
  <span className="flex size-7 items-center justify-center rounded-full border-2 border-ink bg-surface-raised text-base">
    ؟
  </span>
);

/** How to play. Opens by itself on a first visit, and from the "؟" button after that. */
export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="كيف تلعب" icon={HELP_MARK} onClose={onClose}>
      <div className="flex flex-col gap-5 text-[15px] leading-relaxed">
        <p>
          كل يوم كلمة سرية جديدة. خمّن أي كلمة عربية، وسيقيس مدار مدى قرب <strong>معناها</strong> من
          الكلمة السرية، من 0 إلى 100.
        </p>
        <p>
          كل تخمين يظهر كوكباً على الخريطة: كلما اقترب معناه من الكلمة، اقترب من المركز وازداد دفئاً.
          تصل إلى المركز حين تجد الكلمة نفسها. المسافة من المركز وحدها هي ما يهم، أما موضع الكوكب
          حول الدائرة فلا معنى له.
        </p>

        <section className="flex flex-col gap-3 rounded-2xl bg-sky px-4 pt-3 pb-4">
          <h3 className="text-sm font-bold">مقياس القرب</h3>
          <p className="text-sm text-muted">
            الأزرق بارد وبعيد، والبرتقالي ثم الذهبي دافئ وقريب. كلما اقترب المعنى سطع اللون، والشمس
            في آخر المقياس هي الكلمة نفسها.
          </p>
          <ProximityLegend />
        </section>

        <p>
          إن علقت فاطلب تلميحاً، أو استسلم لتعرف الكلمة. يتغيّر التحدي عند منتصف الليل بتوقيت مكة
          المكرمة، ويمكنك لعب تحديات الأيام السابقة متى شئت.
        </p>

        <Button tone="gold" size="lg" onClick={onClose} className="w-full">
          لنبدأ
        </Button>
      </div>
    </Modal>
  );
}
