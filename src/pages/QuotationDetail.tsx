import { MainLayout } from "@/templates/MainLayout";
import { Button } from "@/components/atoms/Button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/molecules/Select";
import { StatusBadge } from "@/components/atoms/StatusBadge";
import { QuotationDocumentPreview } from "@/components/organisms/quotations/QuotationDocumentPreview";
import { generatePDF } from "@/lib/PDF";
import { formatDate } from "@/lib/utils";

import { useBusiness } from "@/useCases/useBusiness";
import { useClient } from "@/useCases/useClient";
import { useQuotation, useQuotationById } from "@/useCases/useQuotation";

import { ArrowLeft, Check, Download, Send, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

export const QuotationDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { clients } = useClient();
  const { updateQuotationStatus, isLoading: isUpdating } = useQuotation();
  const { data: quotation, isLoading: isQuotationLoading } = useQuotationById(id);
  const { businessInfo } = useBusiness();

  const client = clients.find((c) => c.ID === quotation?.ClientID);

  if (isQuotationLoading) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Cargando cotización...</p>
        </div>
      </MainLayout>
    );
  }

  if (!quotation) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-xl font-bold">Cotización no encontrada</p>
          <Link to="/quotations" className="mt-4 underline">
            Volver a cotizaciones
          </Link>
        </div>
      </MainLayout>
    );
  }

  const handleStatusChange = async (status: string) => {
    const result = await updateQuotationStatus(quotation.ID, status as typeof quotation.Status);
    if (result.success) {
      toast.success(`Estado actualizado a ${status}`);
    } else {
      toast.error(result.error || "Error al actualizar el estado");
    }
  };

  const handleDownloadPDF = async () => {
    await generatePDF(quotation, client, businessInfo);
    toast.success("PDF descargado");
  };

  const handleSend = async () => {
    const result = await updateQuotationStatus(quotation.ID, "sent");
    if (result.success) {
      toast.success("Cotizacion marcada como enviada");
    } else {
      toast.error(result.error || "Error al marcar como enviada");
    }
  };

  return (
    <MainLayout>
      <div className="mb-8">
        <Link
          to="/quotations"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a cotizaciones
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-4">
              <h1 className="text-3xl font-bold font-mono tracking-tight">
                {quotation.Number}
              </h1>
              <StatusBadge status={quotation.Status} />
            </div>
            <p className="mt-1 text-muted-foreground">
              Creada el {formatDate(quotation.CreatedAt)}
            </p>
          </div>

          <div className="flex gap-3">
            <Select
              value={quotation.Status}
              onValueChange={handleStatusChange}
              disabled={isUpdating}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Borrador</SelectItem>
                <SelectItem value="sent">Enviada</SelectItem>
                <SelectItem value="approved">Aprobada</SelectItem>
                <SelectItem value="rejected">Rechazada</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" onClick={handleDownloadPDF}>
              <Download className="mr-2 h-4 w-4" />
              PDF
            </Button>

            {quotation.Status === 'draft' && (
              <Button onClick={handleSend} disabled={isUpdating}>
                <Send className="mr-2 h-4 w-4" />
                Marcar Enviada
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {quotation.Status === "sent" ? (
          <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => handleStatusChange("rejected")}
              disabled={isUpdating}
            >
              <X className="mr-2 h-4 w-4" />
              Rechazada
            </Button>
            <Button
              onClick={() => handleStatusChange("approved")}
              disabled={isUpdating}
            >
              <Check className="mr-2 h-4 w-4" />
              Aprobada
            </Button>
          </div>
        ) : null}

        <QuotationDocumentPreview
          quotation={quotation}
          client={client}
          businessInfo={businessInfo}
        />
      </div>
    </MainLayout>
  );
};

