import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Plus, Search, Star, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/molecules/Dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/molecules/Select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/molecules/Form";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { Client, ClientContact } from "@/entities/Client";
import { lookupCompanyByNIT } from "@/useCases/useCompany";
import { cn } from "@/lib/utils";

const contactSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  role: z.string().optional(),
  email: z.email("Email inválido"),
  phone: z.string().min(7, "Teléfono debe tener al menos 7 dígitos"),
  isPrimary: z.boolean(),
});

const clientSchema = z.object({
  PersonType: z.enum(["natural", "juridica"]),
  Company: z.string().optional(),
  Address: z.string().optional(),
  TaxID: z.string().min(4, "El NIT / ID fiscal es obligatorio"),
  Contacts: z.array(contactSchema).min(1, "Agrega al menos una persona de contacto"),
});

type ClientFormData = z.infer<typeof clientSchema>;

interface ClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client | null;
  onSave: (data: Omit<Client, "ID" | "CreatedAt">) => void;
}

interface LookupMeta {
  status: string;
  chamberOfCommerce: string;
  economicActivity: string;
}

function createEmptyContact(isPrimary = false): ClientContact {
  return {
    name: "",
    role: "",
    email: "",
    phone: "",
    isPrimary,
  };
}

function buildInitialContacts(client: Client): ClientContact[] {
  if (client.Contacts && client.Contacts.length > 0) {
    return client.Contacts.map((contact) => ({
      name: contact.name,
      role: contact.role || "",
      email: contact.email,
      phone: contact.phone,
      isPrimary: Boolean(contact.isPrimary),
    }));
  }

  return [
    {
      name: client.Name || "",
      role: "",
      email: client.Email || "",
      phone: client.Phone || "",
      isPrimary: true,
    },
  ];
}

export function ClientDialog({
  open,
  onOpenChange,
  client,
  onSave,
}: ClientDialogProps) {
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupMeta, setLookupMeta] = useState<LookupMeta | null>(null);

  const form = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      PersonType: "juridica",
      Company: "",
      Address: "",
      TaxID: "",
      Contacts: [createEmptyContact(true)],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "Contacts",
  });

  useEffect(() => {
    setLookupMeta(null);

    if (client) {
      form.reset({
        PersonType: client.PersonType || "juridica",
        Company: client.Company || "",
        Address: client.Address || "",
        TaxID: client.TaxID || "",
        Contacts: buildInitialContacts(client),
      });
      return;
    }

    form.reset({
      PersonType: "juridica",
      Company: "",
      Address: "",
      TaxID: "",
      Contacts: [createEmptyContact(true)],
    });
  }, [client, open, form]);

  const taxIdValue = form.watch("TaxID") || "";
  const watchedContacts = form.watch("Contacts");

  const handleTogglePrimary = (targetIndex: number) => {
    const current = form.getValues("Contacts");
    const isCurrentlyPrimary = Boolean(current[targetIndex]?.isPrimary);

    if (isCurrentlyPrimary) {
      form.setValue(`Contacts.${targetIndex}.isPrimary`, false);
      return;
    }

    current.forEach((_, idx) => {
      form.setValue(`Contacts.${idx}.isPrimary`, idx === targetIndex);
    });
  };

  const handleRemoveContact = (targetIndex: number) => {
    if (fields.length <= 1) {
      return;
    }

    remove(targetIndex);
  };

  const handleLookupNIT = async () => {
    const trimmedNit = (form.getValues("TaxID") || "").trim();
    if (!trimmedNit) {
      toast.error("Ingresa primero el NIT para consultar");
      return;
    }

    setIsLookingUp(true);

    try {
      const result = await lookupCompanyByNIT(trimmedNit);

      if (!result.success || !result.data) {
        toast.error(result.error || "No se pudo consultar el NIT");
        return;
      }

      const { data } = result;
      form.setValue("TaxID", data.nit, { shouldValidate: true });

      if (!data.found) {
        setLookupMeta(null);
        toast.info(
          "NIT no encontrado en Datos Abiertos. Se calculó el dígito de verificación; completa los datos manualmente.",
        );
        return;
      }

      const detectedPersonType: "natural" | "juridica" =
        data.personType ??
        (data.legalOrganization?.toUpperCase().includes("PERSONA NATURAL")
          ? "natural"
          : "juridica");

      form.setValue("PersonType", detectedPersonType, { shouldValidate: true });

      if (detectedPersonType === "natural") {
        if (data.name) {
          form.setValue("Contacts.0.name", data.name, { shouldValidate: true });
        }
      } else if (data.name) {
        form.setValue("Company", data.name, { shouldValidate: true });
      }

      setLookupMeta({
        status: data.status,
        chamberOfCommerce: data.chamberOfCommerce,
        economicActivity: data.economicActivity,
      });

      toast.success("Datos cargados desde Datos Abiertos (RUES)");
    } finally {
      setIsLookingUp(false);
    }
  };

  const onSubmit = (data: ClientFormData) => {
    const primaryContact =
      data.Contacts.find((contact) => contact.isPrimary) ?? data.Contacts[0];

    onSave({
      Name: primaryContact.name.trim(),
      Email: primaryContact.email.trim(),
      Phone: primaryContact.phone.trim(),
      PersonType: data.PersonType,
      Company: data.Company?.trim() || "",
      Address: data.Address?.trim() || "",
      TaxID: data.TaxID.trim(),
      Contacts: data.Contacts.map((contact) => ({
        name: contact.name.trim(),
        role: contact.role?.trim() || "",
        email: contact.email.trim(),
        phone: contact.phone.trim(),
        isPrimary: Boolean(contact.isPrimary),
      })),
    });

    form.reset();
    setLookupMeta(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-lg max-h-[92vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <DialogHeader>
          <DialogTitle>
            {client ? "Editar Cliente" : "Nuevo Cliente"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="TaxID"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>NIT / ID Fiscal *</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input
                        placeholder="Ej. 900123456 o 900123456-1"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          setLookupMeta(null);
                        }}
                        className="placeholder:text-gray-500"
                      />
                    </FormControl>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleLookupNIT}
                      disabled={isLookingUp || !taxIdValue.trim()}
                      className="shrink-0"
                    >
                      {isLookingUp ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Consultando
                        </>
                      ) : (
                        <>
                          <Search className="h-4 w-4" />
                          Consultar NIT
                        </>
                      )}
                    </Button>
                  </div>
                  <FormMessage />
                  {lookupMeta ? (
                    <div className="rounded-lg border border-primary/25 bg-secondary/40 px-3 py-2 text-xs text-foreground flex items-start gap-2 mt-1">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-medium">
                          RUES: {lookupMeta.status || "Encontrado"}
                          {lookupMeta.chamberOfCommerce ? ` · ${lookupMeta.chamberOfCommerce}` : ""}
                        </p>
                        {lookupMeta.economicActivity ? (
                          <p className="text-muted-foreground">{lookupMeta.economicActivity}</p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="PersonType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de Persona *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccione un tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="natural">Persona Natural</SelectItem>
                        <SelectItem value="juridica">Persona Jurídica</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="Company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empresa</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Nombre de la empresa"
                        {...field}
                        className="placeholder:text-gray-500"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="Address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dirección</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Dirección completa"
                      {...field}
                      className="placeholder:text-gray-500"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Personas de contacto *
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Agrega los contactos de compras, contabilidad o área técnica.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => append(createEmptyContact(false))}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </Button>
              </div>

              <div className="space-y-3">
                {fields.map((fieldItem, index) => {
                  const isPrimary = watchedContacts?.[index]?.isPrimary ?? false;

                  return (
                    <div
                      key={fieldItem.id}
                      className={cn(
                        "rounded-lg border p-3.5 space-y-3 bg-muted/20",
                        isPrimary ? "border-primary/40 bg-secondary/20" : "border-border",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => handleTogglePrimary(index)}
                          className={cn(
                            "inline-flex items-center gap-1.5 text-xs font-semibold rounded-full px-2.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                            isPrimary
                              ? "bg-primary text-primary-foreground"
                              : "bg-card border border-border text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <Star className={cn("h-3 w-3", isPrimary && "fill-current")} />
                          {isPrimary ? "Contacto principal" : "Marcar principal"}
                        </button>

                        {fields.length > 1 ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveContact(index)}
                            className="h-7 px-2 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormField
                          control={form.control}
                          name={`Contacts.${index}.name`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Nombre *</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Nombre completo"
                                  {...field}
                                  className="h-9 bg-card"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name={`Contacts.${index}.role`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Cargo / Área</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Ej. Compras, Contabilidad"
                                  {...field}
                                  className="h-9 bg-card"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name={`Contacts.${index}.email`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Email *</FormLabel>
                              <FormControl>
                                <Input
                                  type="email"
                                  placeholder="correo@empresa.com"
                                  {...field}
                                  className="h-9 bg-card"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name={`Contacts.${index}.phone`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Teléfono *</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="+57 300 000 0000"
                                  {...field}
                                  className="h-9 bg-card"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                {client ? "Guardar Cambios" : "Crear Cliente"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
