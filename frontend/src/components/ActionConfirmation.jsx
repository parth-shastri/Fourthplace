import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
let requestConfirmation;
export const confirmAction = (message) =>
  new Promise((resolve) =>
    requestConfirmation
      ? requestConfirmation({ message, resolve })
      : resolve(false),
  );
export function ActionConfirmation() {
  const [request, setRequest] = useState(null);
  useEffect(() => {
    requestConfirmation = setRequest;
    return () => {
      requestConfirmation = null;
    };
  }, []);
  const answer = (result) => {
    request?.resolve(result);
    setRequest(null);
  };
  return (
    <AlertDialog
      open={Boolean(request)}
      onOpenChange={(open) => !open && answer(false)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm this change</AlertDialogTitle>
          <AlertDialogDescription>{request?.message}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => answer(false)}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction onClick={() => answer(true)}>
            Confirm
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
