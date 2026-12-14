import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast !rounded-xl !border !bg-card !text-foreground !border-border !shadow-md",
          success:
            "!bg-secondary !text-secondary-foreground !border-primary/30",
          info: "!bg-card !text-foreground !border-primary/40 [&_[data-icon]]:!text-primary",
          warning: "!bg-amber-50 !text-amber-900 !border-amber-300",
          error: "!bg-red-50 !text-destructive !border-destructive/30",
          description: "!text-current !opacity-80",
          actionButton: "!bg-primary !text-primary-foreground",
          cancelButton: "!bg-muted !text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export { Toaster, toast };
