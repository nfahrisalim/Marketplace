import Link from "next/link";
import { Bell, CreditCard, Mail, UserRound } from "lucide-react";

import { InfoDialog } from "@/components/info-dialog";
import { MyListingsDialog } from "@/components/my-listings-dialog";
import { Button } from "@/components/ui/button";

const iconButton = "size-11 rounded-full hover:bg-white [&_svg]:size-6";

export function HeaderActions() {
  return (
    <div className="flex items-center gap-1 text-[#495057]">
      {/* Only the icon fits beside the logo on phones. */}
      <Button
        asChild
        variant="outline"
        className="mr-1 size-11 rounded-full border-2 border-ink bg-white text-ink sm:w-auto sm:px-4 sm:text-base [&_svg]:size-5"
      >
        <Link href="/connect">
          <CreditCard />
          <span className="sr-only sm:not-sr-only">Connect with Stripe</span>
        </Link>
      </Button>
      <InfoDialog
        trigger={
          <Button variant="ghost" className={iconButton} aria-label="Messages">
            <Mail />
          </Button>
        }
        title="Messages"
        description="Open a listing to message its seller. The latest messages appear on the listing page."
      />
      <InfoDialog
        trigger={
          <Button
            variant="ghost"
            className={iconButton}
            aria-label="Notifications"
          >
            <Bell />
          </Button>
        }
        title="Notifications"
        description="Notifications need an account, and Marketplace works without one. Check your listing page for new messages."
      />
      <MyListingsDialog
        trigger={
          <Button
            variant="ghost"
            className={iconButton}
            aria-label="Your listings"
          >
            <UserRound />
          </Button>
        }
      />
    </div>
  );
}
