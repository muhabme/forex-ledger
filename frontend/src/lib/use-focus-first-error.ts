import { useEffect, useRef, useState } from "react";

// Focus the first invalid field after a failed submit, for screen readers
export function useFocusFirstError() {
  const formRef = useRef<HTMLFormElement>(null);
  const [failedSubmits, setFailedSubmits] = useState(0);

  useEffect(() => {
    if (failedSubmits > 0) {
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
    }
  }, [failedSubmits]);

  function focusFirstError() {
    setFailedSubmits((count) => count + 1);
  }

  return { formRef, focusFirstError };
}
