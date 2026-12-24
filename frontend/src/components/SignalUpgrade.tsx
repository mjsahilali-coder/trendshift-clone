import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "@/components/AppLink";

export function SignalUpgrade() {
  const [agreed, setAgreed] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="bg-band border-border flex flex-col gap-4 border-t px-6 py-5">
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
            className="text-muted-foreground cursor-pointer text-sm leading-relaxed"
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
          className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-md px-6 text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50"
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
