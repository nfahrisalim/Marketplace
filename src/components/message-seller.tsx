"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";

import type { MessagePreview } from "@/app/api/messages/route";
import { bareControl, fieldProps, FormField } from "@/components/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  ApiRequestError,
  errorMessage,
  postJson,
  requestJson,
} from "@/lib/client-api";
import { formatTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  LIMITS,
  validateMessage,
  type FieldErrors,
  type MessageField,
} from "@/lib/validation";

type Loaded = { messages: MessagePreview[]; at: number } | { error: string };

function RecentMessages({ loaded }: { loaded: Loaded | null }) {
  return (
    <section aria-labelledby="recent-messages">
      <h2 id="recent-messages" className="mb-3 text-lg">
        Recent messages
      </h2>
      {!loaded ? (
        <Skeleton className="h-16 rounded-2xl" />
      ) : "error" in loaded ? (
        <p className="text-muted-foreground">{loaded.error}</p>
      ) : loaded.messages.length === 0 ? (
        <p className="text-muted-foreground">No messages yet.</p>
      ) : (
        <ul className="space-y-3">
          {loaded.messages.map((message) => (
            <li key={message.id} className="rounded-2xl bg-panel px-4 py-3">
              <p className="text-sm break-all text-muted-foreground">
                {message.buyer_email},{" "}
                {formatTimeAgo(message.created_at, loaded.at)}
              </p>
              <p className="line-clamp-3 break-words">{message.message}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function MessageSeller({ listingId }: { listingId: string }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors<MessageField>>({});
  const [formError, setFormError] = useState<string>();
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    requestJson<{ messages: MessagePreview[] }>(
      `/api/messages?listing_id=${listingId}`,
      { signal: controller.signal },
    )
      .then(({ messages }) => setLoaded({ messages, at: Date.now() }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoaded({ error: errorMessage(error) });
        }
      });
    return () => controller.abort();
  }, [listingId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    const result = validateMessage({ buyer_email: email, message });
    if (!result.ok) {
      setErrors(result.errors);
      document
        .getElementById(result.errors.buyer_email ? "buyer_email" : "message")
        ?.focus();
      return;
    }

    setErrors({});
    setFormError(undefined);
    setStatus("sending");
    try {
      const sent = await postJson<{ message: MessagePreview }>(
        "/api/messages",
        { listing_id: listingId, ...result.data },
      );
      setLoaded((current) => ({
        messages: [
          sent.message,
          ...(current && "messages" in current ? current.messages : []),
        ].slice(0, 5),
        at: Date.now(),
      }));
      setMessage("");
      setStatus("sent");
    } catch (error) {
      if (error instanceof ApiRequestError && error.fields) {
        setErrors(error.fields);
      }
      setFormError(errorMessage(error));
      setStatus("idle");
    }
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="message-heading">
        <h2 id="message-heading" className="mb-3 text-lg">
          Send seller a message
        </h2>
        {status === "sent" ? (
          <Alert role="status" className="rounded-2xl p-4 text-base">
            <CircleCheck className="text-primary" />
            <AlertTitle>Message sent</AlertTitle>
            <AlertDescription className="text-base">
              <p>It was saved with this listing for the seller to read.</p>
              <Button
                variant="outline"
                size="lg"
                onClick={() => setStatus("idle")}
              >
                Send another
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <FormField
              id="buyer_email"
              label="Your email"
              error={errors.buyer_email}
            >
              <Input
                {...fieldProps("buyer_email", errors.buyer_email)}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={LIMITS.email}
                className={bareControl}
              />
            </FormField>
            <FormField id="message" label="Message" error={errors.message}>
              <Textarea
                {...fieldProps("message", errors.message)}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={LIMITS.message}
                placeholder="Is this available?"
                className={cn(bareControl, "min-h-32 resize-none")}
              />
            </FormField>
            {formError && (
              <Alert
                variant="destructive"
                className="rounded-2xl p-4 text-base"
              >
                <CircleAlert />
                <AlertTitle>Your message was not sent</AlertTitle>
                <AlertDescription className="text-base">
                  {formError}
                </AlertDescription>
              </Alert>
            )}
            <Button
              type="submit"
              size="xl"
              className="w-full"
              disabled={status === "sending"}
            >
              {status === "sending" && <Loader2 className="animate-spin" />}
              {status === "sending" ? "Sending" : "Send"}
            </Button>
          </form>
        )}
      </section>
      <RecentMessages loaded={loaded} />
    </div>
  );
}
