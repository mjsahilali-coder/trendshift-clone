import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "@/components/AppLink";

export function SignalUpgrade() {
  const [agreed, setAgreed] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="border-border/60 bg-resting/30 flex flex-col gap-3.5 border-t px-5 py-5 sm:px-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <input
            id="signal-terms-checkbox"
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="accent-primary focus-ring mt-0.5 size-4 shrink-0 cursor-pointer rounded"
          />
          <label
            htmlFor="signal-terms-checkbox"
            className="text-muted-foreground cursor-pointer text-[13px] leading-relaxed"
          >
            I understand the{" "}
            <Link
              href="#subscription-terms"
              className="text-primary font-medium hover:underline hover:underline-offset-4"
            >
              subscription terms
            </Link>{" "}
            (no re-distribution of the data) and the{" "}
            <Link
              href="#cancellation"
              className="text-primary font-medium hover:underline hover:underline-offset-4"
            >
              cancellation policy
            </Link>
          </label>
        </div>
        <button
          type="button"
          disabled={!agreed}
          onClick={() => navigate("/login")}
          className="btn-primary focus-ring h-11 w-full shrink-0 rounded-xl px-6 text-sm whitespace-nowrap outline-none disabled:pointer-events-none disabled:border disabled:border-border/70 disabled:bg-resting disabled:bg-none disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none"
        >
          Upgrade to Signal
        </button>
      </div>
      <p className="text-muted-foreground text-center text-xs">
        Billed monthly via Stripe. Cancel anytime
      </p>
    </div>
  );
}
