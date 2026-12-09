"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { unlockVault } from "@/app/vault/actions";

export function FinanceLock() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submitPin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{4}$/.test(pin) || pending) return;

    setPending(true);
    setError("");
    try {
      const result = await unlockVault(pin);
      if (result.ok) {
        setPin("");
        router.refresh();
      } else if (!result.configured) {
        setError("The Secret PIN is not configured on this deployment.");
      } else {
        setError("That PIN did not match.");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="finance-lock-page">
      <section className="finance-lock-panel" aria-labelledby="finance-lock-title">
        <p className="finance-lock-kicker">Finance / private</p>
        <div className="finance-lock-art" aria-hidden="true">
          <svg viewBox="0 0 360 250" role="presentation">
            <path className="finance-lock-shackle" d="M66 112V79a48 48 0 0 1 96 0v33" />
            <rect className="finance-lock-body" x="48" y="106" width="132" height="112" rx="18" />
            <circle className="finance-lock-keyhole" cx="114" cy="152" r="10" />
            <path className="finance-lock-keyhole" d="M110 160h8l6 27h-20z" />
            <path className="finance-lock-shirt" d="M224 136q35-23 69 0l19 87h-106z" />
            <path className="finance-lock-neck" d="M270 118v26h-22v-26" />
            <circle className="finance-lock-face" cx="259" cy="82" r="38" />
            <path className="finance-lock-hair" d="M221 81q-4-40 37-43 37 4 38 38-15-16-29-24-17 19-46 21z" />
            <path className="finance-lock-face-line" d="M244 83h1m27 0h1m-21 17q8 6 16 0" />
            <path className="finance-lock-arm" d="M235 151q-12-9-24-30" />
            <path className="finance-lock-sleeve" d="M223 139q-15 2-22 15l16 21 21-16z" />
            <g className="finance-lock-finger">
              <circle className="finance-lock-hand" cx="211" cy="111" r="8" />
              <path className="finance-lock-hand" d="M211 108V70m1 40 11-7" />
            </g>
          </svg>
        </div>
        <h1 id="finance-lock-title">You nosey boy.</h1>
        <form onSubmit={submitPin} className="finance-lock-form">
          <label htmlFor="finance-pin">Enter PIN</label>
          <div className="finance-lock-controls">
            <input
              id="finance-pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              autoComplete="current-password"
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, "").slice(0, 4));
                setError("");
              }}
              aria-describedby={error ? "finance-pin-error" : undefined}
              required
            />
            <button type="submit" disabled={pending}>
              {pending ? "Checking" : "Unlock"}
            </button>
          </div>
          {error && (
            <p id="finance-pin-error" className="finance-lock-error" role="alert">
              {error}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
