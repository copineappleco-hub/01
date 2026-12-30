/* Sources, modified from vercel/ai-elements. Local, accessible case sheets instead of external links. */

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@radix-ui/react-collapsible";
const cn = (...args) => args.filter(Boolean).join(" ");
import { BookIcon, ChevronDownIcon } from "lucide-react";
import type { ComponentProps } from "react";

export type SourcesProps = ComponentProps<"div">;

export const Sources = ({ className, ...props }: SourcesProps) => (
  <Collapsible
    className={cn("sources", className)}
    {...props}
  />
);

export type SourcesTriggerProps = ComponentProps<typeof CollapsibleTrigger> & {
  count: number;
};

export const SourcesTrigger = ({
  className,
  count,
  children,
  ...props
}: SourcesTriggerProps) => (
  <CollapsibleTrigger
    className={cn("sourceToggle", className)}
    {...props}
  >
    {children ?? (
      <>
        <span>查看 {count} 份资料</span>
        <ChevronDownIcon size={16} />
      </>
    )}
  </CollapsibleTrigger>
);

export type SourcesContentProps = ComponentProps<typeof CollapsibleContent>;

export const SourcesContent = ({
  className,
  ...props
}: SourcesContentProps) => (
  <CollapsibleContent
    className={cn(
      "sourceList", className)}
    {...props}
  />
);

export type SourceProps = ComponentProps<"button">;

export const Source = ({ title, children, ...props }: SourceProps) => (
  <button type="button" className="srcLine" {...props}
  >
    {children ?? (
      <>
        <BookIcon size={16} />
        <span className="block font-medium">{title}</span>
      </>
    )}
  </button>
);
