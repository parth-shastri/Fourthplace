import { useEffect, useRef, useState } from "react";
import { CircleCheck, Nfc } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { writeCardLink } from "@/lib/card-link";
import { site } from "@/lib/site";

const address = site.url.replace("https://", "");

/** Put the website link on a card. Show it only where `canWriteCards` is true. `registered` follows a new registration. */
export default function CardLinkDialog({ name, registered = false, close }) {
  const [step, setStep] = useState("ready"),
    [error, setError] = useState("");
  const writing = useRef(null);
  useEffect(() => () => writing.current?.abort(), []);

  async function write() {
    const controller = new AbortController();
    writing.current = controller;
    setError("");
    setStep("writing");
    try {
      await writeCardLink(controller.signal);
      setStep("done");
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e.message);
      setStep("ready");
    }
  }

  const done = step === "done";
  const Icon = done ? CircleCheck : Nfc;
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {done
              ? "The card is ready"
              : registered
                ? `${name} is registered`
                : "Add the website link"}
          </DialogTitle>
          <DialogDescription>
            {done
              ? `Lift the card away. A tap on a phone now shows ${address}.`
              : registered
                ? "Add the website link to the card, so a tap on a phone shows the website."
                : `A tap on a phone then shows ${address}. The card ID and points do not change.`}
          </DialogDescription>
        </DialogHeader>
        <div
          role="status"
          className="grid justify-items-center gap-4 rounded-xl bg-muted px-6 py-8 text-center"
        >
          <Icon
            aria-hidden="true"
            strokeWidth={1.5}
            className={`size-12 ${step === "writing" ? "motion-safe:animate-pulse" : ""}`}
          />
          <p className="max-w-xs text-[15px]">
            {done
              ? "The website link is on the card."
              : step === "writing"
                ? "Hold the card against the back of this phone. Keep it still."
                : "Keep the card near. Select the button, then hold the card against the back of this phone."}
          </p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          {done ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={close}>
                {registered ? "Skip" : "Cancel"}
              </Button>
              <Button onClick={write} disabled={step === "writing"}>
                {step === "writing"
                  ? "Waiting for the card…"
                  : error
                    ? "Try again"
                    : "Write the link"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
