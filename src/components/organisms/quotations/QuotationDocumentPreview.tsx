import { Globe, Mail, MapPin, Phone } from "lucide-react";
import { BusinessInfo } from "@/entities/BusinessInfo";
import { Client } from "@/entities/Client";
import { Quotation } from "@/entities/Quotation";
import { formatCurrency, formatDate } from "@/lib/utils";

interface QuotationDocumentPreviewProps {
  quotation: Quotation;
  client?: Client;
  businessInfo: BusinessInfo;
}

const MIN_VISIBLE_ROWS = 5;

function renderFormattedLines(rawText?: string) {
  if (!rawText?.trim()) {
    return null;
  }

  return rawText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const isBullet = line.startsWith("-") || line.startsWith("•");
      const content = isBullet ? line.slice(1).trim() : line;

      if (isBullet) {
        return (
          <div key={index} className="flex items-start gap-2 text-sm text-[#52646D]">
            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F3547] shrink-0" />
            <span>{content}</span>
          </div>
        );
      }

      return (
        <p key={index} className="text-sm text-[#52646D]">
          {content}
        </p>
      );
    });
}

export function QuotationDocumentPreview({
  quotation,
  client,
  businessInfo,
}: QuotationDocumentPreviewProps) {
  const showDiscountColumn = quotation.Items.some((item) => item.Discount > 0);
  const emptyRowCount = Math.max(0, MIN_VISIBLE_ROWS - quotation.Items.length);
  const clientPrimaryName =
    client?.Company || client?.Name || quotation.ClientName || "Cliente";
  const clientContactName =
    client?.Company && client?.Name && client.Company !== client.Name ? client.Name : "";

  const footerItems = [
    businessInfo.phone
      ? { icon: Phone, text: businessInfo.phone }
      : null,
    businessInfo.email
      ? { icon: Mail, text: businessInfo.email }
      : null,
    businessInfo.website
      ? { icon: Globe, text: businessInfo.website }
      : businessInfo.address
        ? { icon: MapPin, text: businessInfo.address }
        : null,
  ].filter((entry): entry is { icon: typeof Phone; text: string } => entry !== null);

  return (
    <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden max-w-4xl mx-auto min-h-[760px] flex flex-col">
      {businessInfo.pdfHeader?.headerImage ? (
        <div
          className={
            businessInfo.pdfHeader.showBorder !== false
              ? "border-b border-border px-6 pt-6 pb-4"
              : "px-6 pt-6"
          }
        >
          <img
            src={businessInfo.pdfHeader.headerImage}
            alt={businessInfo.name}
            className="w-full max-h-28 object-contain"
          />
        </div>
      ) : null}

      <div className="flex-1 flex flex-col p-6 sm:p-10">
        <div className="space-y-7">
        {/* Top Title + Company Brand */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0082A6]">
            Cotización
          </h2>

          <div className="flex items-center gap-3 sm:justify-end">
            {businessInfo.logo ? (
              <img
                src={businessInfo.logo}
                alt={businessInfo.name}
                className="h-12 w-auto max-w-[120px] object-contain"
              />
            ) : null}
            <div className="sm:text-right">
              <p className="font-bold text-[#0F3547] text-base sm:text-lg leading-tight">
                {businessInfo.name}
              </p>
              {businessInfo.taxId ? (
                <p className="text-xs text-[#52646D] mt-0.5">
                  NIT: {businessInfo.taxId}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/* Client + Quotation Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#0F3547]">Cliente:</p>
            <p className="font-bold text-[#0F3547] text-base">{clientPrimaryName}</p>
            {clientContactName ? (
              <p className="text-[#52646D]">Atención: {clientContactName}</p>
            ) : null}
            {client?.Email ? <p className="text-[#52646D]">{client.Email}</p> : null}
            {client?.Phone ? <p className="text-[#52646D]">{client.Phone}</p> : null}
          </div>

          <div className="sm:text-right space-y-0.5">
            <p className="font-bold text-[#0F3547] text-base font-mono">
              No. {quotation.Number}
            </p>
            <p className="text-[#52646D]">
              Fecha: {formatDate(quotation.CreatedAt)}
            </p>
            <p className="text-xs text-[#52646D]">
              Válida hasta: {formatDate(quotation.ValidUntil)}
            </p>
          </div>
        </div>

        {/* Subject / Scope */}
        {quotation.IntroductionText || quotation.ScopeDetails ? (
          <div className="space-y-1.5">
            {quotation.IntroductionText ? (
              <h3 className="font-bold text-[#0F3547] text-base">
                {quotation.IntroductionText}
              </h3>
            ) : null}
            {quotation.ScopeDetails ? (
              <p className="text-sm text-[#52646D] whitespace-pre-line leading-relaxed">
                {quotation.ScopeDetails}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#0F3547] text-white">
                <th className="py-3 px-4 text-left font-semibold border-2 border-white">
                  Producto / Servicio
                </th>
                <th className="py-3 px-4 text-left font-semibold border-2 border-white">
                  Descripción
                </th>
                <th className="py-3 px-3 text-center font-semibold border-2 border-white w-20">
                  Cantidad
                </th>
                <th className="py-3 px-4 text-right font-semibold border-2 border-white w-32">
                  Precio
                </th>
                {showDiscountColumn ? (
                  <th className="py-3 px-3 text-center font-semibold border-2 border-white w-20">
                    Desc.
                  </th>
                ) : null}
                <th className="py-3 px-3 text-center font-semibold border-2 border-white w-20">
                  IVA
                </th>
                <th className="py-3 px-4 text-right font-semibold border-2 border-white w-32">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody>
              {quotation.Items.map((item, idx) => (
                <tr key={item.ProductID || idx} className="bg-[#EDF4F6] text-[#0F3547]">
                  <td className="py-3 px-4 border-2 border-white align-top font-medium text-[#0F3547]">
                    {item.ProductName}
                  </td>
                  <td className="py-3 px-4 border-2 border-white align-top text-xs text-[#52646D] leading-relaxed">
                    {item.Description?.trim() || "—"}
                  </td>
                  <td className="py-3 px-3 border-2 border-white text-center tabular-nums text-[#52646D]">
                    {item.Quantity}
                  </td>
                  <td className="py-3 px-4 border-2 border-white text-right tabular-nums text-[#52646D]">
                    {formatCurrency(item.UnitPrice)}
                  </td>
                  {showDiscountColumn ? (
                    <td className="py-3 px-3 border-2 border-white text-center tabular-nums text-[#52646D]">
                      {item.Discount > 0 ? `${item.Discount}%` : "—"}
                    </td>
                  ) : null}
                  <td className="py-3 px-3 border-2 border-white text-center tabular-nums text-[#52646D]">
                    {item.TaxRate ?? 0}%
                  </td>
                  <td className="py-3 px-4 border-2 border-white text-right font-semibold tabular-nums text-[#0F3547]">
                    {formatCurrency(item.Subtotal)}
                  </td>
                </tr>
              ))}
              {Array.from({ length: emptyRowCount }).map((_, idx) => (
                <tr key={`empty-${idx}`} className="bg-[#EDF4F6] h-11">
                  <td className="border-2 border-white">&nbsp;</td>
                  <td className="border-2 border-white">&nbsp;</td>
                  <td className="border-2 border-white">&nbsp;</td>
                  <td className="border-2 border-white">&nbsp;</td>
                  {showDiscountColumn ? <td className="border-2 border-white">&nbsp;</td> : null}
                  <td className="border-2 border-white">&nbsp;</td>
                  <td className="border-2 border-white">&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-full sm:w-64 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#52646D]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatCurrency(quotation.Subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#52646D]">
              <span>{quotation.TaxRate > 0 ? `IVA (${quotation.TaxRate}%)` : "IVA"}</span>
              <span className="tabular-nums">{formatCurrency(quotation.TaxAmount)}</span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-[#C4DEE3] text-base font-extrabold text-[#0F3547]">
              <span>TOTAL</span>
              <span className="tabular-nums">{formatCurrency(quotation.Total)}</span>
            </div>
          </div>
        </div>

        </div>

        {/* Conditions & Delivery */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mt-auto pt-10">
          <div className="space-y-1.5">
            <h4 className="font-bold text-[#0082A6] text-base">Condiciones</h4>
            {quotation.PaymentTerms ? (
              <div className="space-y-1">{renderFormattedLines(quotation.PaymentTerms)}</div>
            ) : null}
            {quotation.Note ? (
              <div className="space-y-1 pt-1">{renderFormattedLines(quotation.Note)}</div>
            ) : null}
            {!quotation.PaymentTerms && !quotation.Note ? (
              <p className="text-sm text-[#52646D]">
                Precios sujetos a la vigencia indicada.
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-[#0082A6] text-base">Entrega</h4>
            {quotation.WarrantyInfo ? (
              <div className="space-y-1">{renderFormattedLines(quotation.WarrantyInfo)}</div>
            ) : null}
            <div className="pt-1 text-sm">
              <p className="font-bold text-[#0F3547]">Vigencia</p>
              <p className="text-[#52646D]">
                Válida hasta el {formatDate(quotation.ValidUntil)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Contact Footer */}
      {footerItems.length > 0 ? (
        <div className="bg-[#0082A6] text-white px-6 sm:px-10 py-3.5">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs sm:text-sm font-medium">
            {footerItems.map(({ icon: Icon, text }, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0F3547] text-white shrink-0">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
