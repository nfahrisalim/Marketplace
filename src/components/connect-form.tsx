"use client";

import { useState, type FormEvent } from "react";
import { CircleAlert, Loader2 } from "lucide-react";

import { bareControl, fieldProps, FormField } from "@/components/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiRequestError, errorMessage, postJson } from "@/lib/client-api";
import { useLeaving } from "@/lib/use-leaving";
import { LIMITS, validateConnect } from "@/lib/validation";

export function ConnectForm() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [leaving, setLeaving] = useLeaving();

  function showFieldError(error: string | undefined) {
    setFieldError(error);
    if (error) document.getElementById("email")?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (leaving) return;
    setFormError(undefined);
    const result = validateConnect({ email });
    if (!result.ok) {
      showFieldError(result.errors.email);
      return;
    }

    setFieldError(undefined);
    setLeaving(true);
    try {
      const { url } = await postJson<{ url: string }>(
        "/api/stripe/connect",
        result.data,
      );
      window.location.assign(url);
    } catch (error) {
      setLeaving(false);
      if (error instanceof ApiRequestError && error.fields?.email) {
        showFieldError(error.fields.email);
      } else {
        setFormError(errorMessage(error));
      }
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormField
        id="email"
        label="Email you use on your listings"
        error={fieldError}
      >
        <Input
          {...fieldProps("email", fieldError)}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setFieldError(undefined);
          }}
          maxLength={LIMITS.email}
          className={bareControl}
        />
      </FormField>
      {formError && (
        <Alert variant="destructive" className="rounded-2xl p-4 text-base">
          <CircleAlert />
          <AlertTitle>Stripe did not open</AlertTitle>
          <AlertDescription className="text-base">{formError}</AlertDescription>
        </Alert>
      )}
      <Button
        type="submit"
        size="xl"
        className="w-full sm:w-auto"
        disabled={leaving}
      >
        {leaving && <Loader2 className="animate-spin" />}
        {leaving ? "Opening Stripe" : "Connect with Stripe"}
      </Button>
    </form>
  );
}
