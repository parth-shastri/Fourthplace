import { site } from "./site";

/** Only Chrome on Android lets a web page write to a card. */
export const canWriteCards = () => "NDEFReader" in window;

const MESSAGES = {
  NotAllowedError:
    "Chrome does not have permission to use NFC. Allow NFC for this site, then try again.",
  NotSupportedError:
    "This phone or this card cannot store a link. Try an NTAG213, NTAG215, or NTAG216 card.",
  NotReadableError:
    "NFC is off. Turn on NFC in the phone settings, then try again.",
  NetworkError:
    "The card moved too soon. Hold it still against the phone, then try again.",
};

/**
 * Write the website address to the next card that touches the phone. This
 * replaces a link that is already on the card. The card ID does not change.
 */
export async function writeCardLink(signal) {
  try {
    await new window.NDEFReader().write(
      { records: [{ recordType: "url", data: site.url }] },
      { overwrite: true, signal },
    );
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      MESSAGES[error.name] ||
        "The link was not saved. The card may be locked. Try again, or use another card.",
      { cause: error },
    );
  }
}
