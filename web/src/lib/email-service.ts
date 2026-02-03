import { prisma } from "@/lib/prisma";
import { logSystemEvent } from "@/lib/logging";
import { LogSource, Language } from "@prisma/client";
import nodemailer from "nodemailer";

// Configuração do transporte de email
let transporter: nodemailer.Transporter | null = null;

// Inicializar transporte de email
function initEmailTransporter() {
  if (transporter) return;

  const emailProvider = process.env.EMAIL_PROVIDER || "nodemailer";

  if (emailProvider === "nodemailer") {
    const smtpConfig = {
      host: process.env.EMAIL_SERVER || "smtp.gmail.com",
      port: parseInt(process.env.EMAIL_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
      tls: {
        rejectUnauthorized: false,
      },
    };

    transporter = nodemailer.createTransport(smtpConfig);

    // Verificar conexão
    transporter.verify(function (error, success) {
      if (error) {
        console.error("[Email] Erro na configuração SMTP:", error);
      } else {
        console.log("[Email] SMTP configurado com sucesso!");
      }
    });
  }
}

/**
 * Send email using Nodemailer
 */
async function sendEmailReal(
  to: string,
  subject: string,
  htmlContent: string,
  fromEmail?: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    initEmailTransporter();

    if (!transporter) {
      console.warn("[Email] No email transporter configured. Email not sent.");
      return {
        success: false,
        message: "Email transporter not configured",
      };
    }

    const from = fromEmail || process.env.EMAIL_USER || "tracking@seusite.com";

    const mailOptions = {
      from,
      to,
      subject,
      html: htmlContent,
      text: `Seu pedido tem um novo código de rastreamento. Acesse para acompanhar: ${
        process.env.TRACKING_BASE_URL || "https://seusite.com/tracking"
      }`,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log("[Email] Email sent:", info.messageId);

    return {
      success: true,
      message: `Email sent with ID: ${info.messageId}`,
    };
  } catch (error: any) {
    console.error("[Email] Error sending email:", error);

    let errorMessage = error.message;
    if (error.code === "EAUTH") {
      errorMessage = "Authentication failed. Check SMTP credentials.";
    } else if (error.code === "ECONNECTION") {
      errorMessage = "Connection to SMTP server failed.";
    }

    return {
      success: false,
      message: errorMessage || "Failed to send email",
    };
  }
}

/**
 * Send tracking notification email to customer
 * Design moderno e focado apenas nas informações do rastreamento
 */
export async function sendTrackingEmailToCustomer(
  orderId: string,
  trackingId: string,
  trackingCode: string,
  carrier: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    // Buscar informações do pedido com seller (User) e customer
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: true,
        seller: true, // Agora seller é User
        Tracking: true,
      },
    });

    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    if (!order.customer?.email) {
      throw new Error(`Customer email not found for order ${orderId}`);
    }

    const customerEmail = order.customer.email;
    const sellerName = order.seller?.name || "Nossa Loja";
    const orderNumber = order.external_id;

    // Determinar o idioma baseado no seller (User)
    const sellerLanguage = order.seller?.language || Language.ENGLISH;
    const customerLanguage =
      sellerLanguage === Language.PORTUGUESE ? "pt" : "en";

    // Configurar o link de tracking
    const trackingBaseUrl =
      process.env.TRACKING_BASE_URL || "https://seusite.com/tracking";
    const trackingLink = `${trackingBaseUrl}/${trackingCode}`;

    // Textos baseados no idioma
    const emailTexts = {
      pt: {
        subject: `📦 Rastreamento Criado - Pedido #${orderNumber}`,
        title: "Rastreamento Criado!",
        subtitle: "Seu pedido já tem um código de rastreamento ativo",
        orderInfo: "📋 Informações do Pedido",
        orderNumber: "Número do Pedido",
        purchaseDate: "Data da Compra",
        store: "Loja",
        customerLabel: "Cliente",
        trackingCode: "🚚 Código de Rastreamento",
        trackingInstruction:
          "Use este código para acompanhar sua entrega em tempo real",
        trackButton: "Acompanhar Entrega",
        orCopy: "ou copie o código acima no site da transportadora",
        trackingStatus: "📈 Status do Rastreamento",
        trackingCreated: "Rastreamento Criado",
        trackingCreatedDesc: "Código gerado e ativado no sistema",
        awaitingPickup: "Aguardando Coleta",
        awaitingPickupDesc: "A transportadora irá coletar o pacote em breve",
        inTransit: "Em Trânsito",
        inTransitDesc: "Pacote será transportado para o centro de distribuição",
        delivery: "Entrega",
        deliveryDesc: "Pacote será entregue no endereço informado",
        footerText: "Acompanhamento de Entregas",
        autoEmail: "Este é um email automático, por favor não responda",
        allRightsReserved: "Todos os direitos reservados",
      },
      en: {
        subject: `📦 Tracking Created - Order #${orderNumber}`,
        title: "Tracking Created!",
        subtitle: "Your order now has an active tracking code",
        orderInfo: "📋 Order Information",
        orderNumber: "Order Number",
        purchaseDate: "Purchase Date",
        store: "Store",
        customerLabel: "Customer",
        trackingCode: "🚚 Tracking Code",
        trackingInstruction:
          "Use this code to track your delivery in real time",
        trackButton: "Track Delivery",
        orCopy: "or copy the code above on the carrier's website",
        trackingStatus: "📈 Tracking Status",
        trackingCreated: "Tracking Created",
        trackingCreatedDesc: "Code generated and activated in the system",
        awaitingPickup: "Awaiting Pickup",
        awaitingPickupDesc: "The carrier will pick up the package soon",
        inTransit: "In Transit",
        inTransitDesc: "Package will be transported to the distribution center",
        delivery: "Delivery",
        deliveryDesc: "Package will be delivered to the provided address",
        footerText: "Delivery Tracking",
        autoEmail: "This is an automated email, please do not reply",
        allRightsReserved: "All rights reserved",
      },
    };

    const texts =
      emailTexts[customerLanguage as keyof typeof emailTexts] || emailTexts.en;

    // Assunto do email
    const emailSubject = texts.subject;

    // Template de email moderno e limpo
    const emailBody = `
<!DOCTYPE html>
<html lang="${customerLanguage}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${texts.title}</title>
    <style>
        /* Reset e configurações gerais */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f8fafc;
            margin: 0;
            padding: 20px;
        }
        
        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);
        }
        
        /* Header */
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px 30px;
            text-align: center;
        }
        
        .header-icon {
            font-size: 48px;
            margin-bottom: 20px;
            display: inline-block;
        }
        
        .header h1 {
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 10px;
            letter-spacing: -0.5px;
        }
        
        .header p {
            font-size: 16px;
            opacity: 0.9;
            max-width: 500px;
            margin: 0 auto;
        }
        
        /* Conteúdo principal */
        .content {
            padding: 40px 30px;
        }
        
        /* Card de informações do pedido */
        .order-card {
            background: #f8fafc;
            border-radius: 12px;
            padding: 24px;
            margin-bottom: 30px;
            border: 1px solid #e2e8f0;
        }
        
        .order-card h2 {
            color: #2d3748;
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .info-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 16px;
        }
        
        .info-item {
            background: white;
            padding: 16px;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
        }
        
        .info-label {
            font-size: 12px;
            color: #718096;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            font-weight: 600;
            margin-bottom: 6px;
            display: block;
        }
        
        .info-value {
            font-size: 16px;
            color: #2d3748;
            font-weight: 500;
        }
        
        /* Card do código de rastreamento */
        .tracking-card {
            background: linear-gradient(135deg, #f0f4ff 0%, #f5f0ff 100%);
            border-radius: 16px;
            padding: 32px;
            text-align: center;
            margin: 30px 0;
            border: 2px solid #e0e7ff;
        }
        
        .tracking-card h3 {
            color: #4f46e5;
            font-size: 20px;
            font-weight: 600;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
        }
        
        .tracking-code {
            background: white;
            padding: 20px;
            border-radius: 12px;
            margin: 20px 0;
            border: 2px dashed #c7d2fe;
        }
        
        .code {
            font-family: 'Courier New', monospace;
            font-size: 28px;
            font-weight: 700;
            color: #4f46e5;
            letter-spacing: 3px;
            padding: 10px;
            background: #f8fafc;
            border-radius: 8px;
            display: inline-block;
            margin: 10px 0;
        }
        
        .carrier-badge {
            display: inline-block;
            background: #4f46e5;
            color: white;
            padding: 8px 20px;
            border-radius: 20px;
            font-size: 14px;
            font-weight: 500;
            margin-top: 10px;
        }
        
        /* Botão de ação - COR DO TEXTO MUDADA PARA BRANCO */
        .tracking-button {
            display: inline-block;
            background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
            color: white !important; /* Cor do texto mudada para branco */
            text-decoration: none;
            padding: 16px 40px;
            border-radius: 12px;
            font-weight: 600;
            font-size: 16px;
            margin: 25px 0;
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(79, 70, 229, 0.2);
        }
        
        .tracking-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(79, 70, 229, 0.3);
            color: white !important; /* Garantir que continue branco no hover */
        }
        
        .button-icon {
            margin-right: 8px;
        }
        
        /* Status timeline */
        .status-timeline {
            background: white;
            border-radius: 12px;
            padding: 24px;
            margin-top: 30px;
            border: 1px solid #e2e8f0;
        }
        
        .status-timeline h4 {
            color: #2d3748;
            font-size: 16px;
            font-weight: 600;
            margin-bottom: 20px;
        }
        
        .timeline-item {
            display: flex;
            align-items: flex-start;
            margin-bottom: 20px;
            padding-bottom: 20px;
            border-bottom: 1px solid #e2e8f0;
        }
        
        .timeline-item:last-child {
            border-bottom: none;
            margin-bottom: 0;
            padding-bottom: 0;
        }
        
        .timeline-icon {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: #10b981;
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 16px;
            flex-shrink: 0;
        }
        
        .timeline-content h5 {
            color: #2d3748;
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 4px;
        }
        
        .timeline-content p {
            color: #718096;
            font-size: 13px;
        }
        
        /* Footer */
        .footer {
            margin-top: 40px;
            padding-top: 30px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            color: #718096;
            font-size: 14px;
        }
        
        .footer p {
            margin-bottom: 8px;
        }
        
        .company-name {
            color: #4f46e5;
            font-weight: 600;
        }
        
        .support-info {
            background: #f8fafc;
            padding: 16px;
            border-radius: 8px;
            margin: 20px 0;
            font-size: 13px;
        }
        
        /* Responsividade */
        @media (max-width: 480px) {
            body {
                padding: 10px;
            }
            
            .email-container {
                border-radius: 12px;
            }
            
            .header {
                padding: 30px 20px;
            }
            
            .content {
                padding: 25px 20px;
            }
            
            .info-grid {
                grid-template-columns: 1fr;
            }
            
            .tracking-card {
                padding: 20px;
            }
            
            .code {
                font-size: 22px;
                letter-spacing: 2px;
                padding: 8px;
            }
            
            .tracking-button {
                display: block;
                padding: 14px 20px;
                margin: 20px 0;
            }
        }
    </style>
</head>
<body>
    <div class="email-container">
        <!-- Header -->
        <div class="header">
            <div class="header-icon">📦</div>
            <h1>${texts.title}</h1>
            <p>${texts.subtitle}</p>
        </div>
        
        <!-- Conteúdo -->
        <div class="content">
            <!-- Informações do pedido -->
            <div class="order-card">
                <h2>${texts.orderInfo}</h2>
                <div class="info-grid">
                    <div class="info-item">
                        <span class="info-label">${texts.orderNumber}</span>
                        <span class="info-value">#${orderNumber}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">${texts.purchaseDate}</span>
                        <span class="info-value">${new Date(
                          order.created_at,
                        ).toLocaleDateString(
                          customerLanguage === "pt" ? "pt-BR" : "en-US",
                        )}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">${texts.store}</span>
                        <span class="info-value">${sellerName}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">${texts.customerLabel}</span>
                        <span class="info-value">${
                          order.customer.name ||
                          (customerLanguage === "pt" ? "Cliente" : "Customer")
                        }</span>
                    </div>
                </div>
            </div>
            
            <!-- Código de rastreamento -->
            <div class="tracking-card">
                <h3>${texts.trackingCode}</h3>
                
                <div class="tracking-code">
                    <div class="code">${trackingCode}</div>
                    <div class="carrier-badge">${carrier}</div>
                </div>
                
                <p style="color: #64748b; margin: 15px 0;">
                    ${texts.trackingInstruction}
                </p>
                
                <a href="${trackingLink}" class="tracking-button" target="_blank">
                    <span class="button-icon">🔍</span>
                    ${texts.trackButton}
                </a>
                
                <p style="color: #94a3b8; font-size: 14px; margin-top: 15px;">
                    ${texts.orCopy}
                </p>
            </div>
            
            <!-- Timeline de status -->
            <div class="status-timeline">
                <h4>${texts.trackingStatus}</h4>
                
                <div class="timeline-item">
                    <div class="timeline-icon">✓</div>
                    <div class="timeline-content">
                        <h5>${texts.trackingCreated}</h5>
                        <p>${texts.trackingCreatedDesc}</p>
                        <p style="color: #94a3b8; font-size: 12px;">${new Date().toLocaleString(
                          customerLanguage === "pt" ? "pt-BR" : "en-US",
                        )}</p>
                    </div>
                </div>
                
                <div class="timeline-item">
                    <div class="timeline-icon">⏳</div>
                    <div class="timeline-content">
                        <h5>${texts.awaitingPickup}</h5>
                        <p>${texts.awaitingPickupDesc}</p>
                    </div>
                </div>
                
                <div class="timeline-item">
                    <div class="timeline-icon">🔄</div>
                    <div class="timeline-content">
                        <h5>${texts.inTransit}</h5>
                        <p>${texts.inTransitDesc}</p>
                    </div>
                </div>
                
                <div class="timeline-item">
                    <div class="timeline-icon">🏠</div>
                    <div class="timeline-content">
                        <h5>${texts.delivery}</h5>
                        <p>${texts.deliveryDesc}</p>
                    </div>
                </div>
            </div>
            
            <!-- Footer -->
            <div class="footer">
                <p><span class="company-name">${sellerName}</span> • ${
                  texts.footerText
                }</p>
                <p>${texts.autoEmail}</p>
                <p style="font-size: 12px; color: #94a3b8; margin-top: 15px;">
                    © ${new Date().getFullYear()} ${sellerName}. ${
                      texts.allRightsReserved
                    }.
                </p>
            </div>
        </div>
    </div>
</body>
</html>
    `;

    // Enviar email
    const sellerEmail = order.seller?.email;
    const emailFrom = sellerEmail
      ? `"${sellerName}" <${process.env.EMAIL_USER || "tracking@seusite.com"}>`
      : process.env.EMAIL_USER || "tracking@seusite.com";

    const sendResult = await sendEmailReal(
      customerEmail,
      emailSubject,
      emailBody,
      emailFrom,
    );

    await logSystemEvent({
      level: sendResult.success ? "INFO" : "ERROR",
      source: LogSource.SYSTEM,
      message: sendResult.success
        ? "Tracking email sent successfully to customer"
        : "Failed to send tracking email to customer",
      context: {
        orderId,
        customerEmail,
        customerLanguage,
        sellerLanguage,
        trackingCode,
        carrier,
        trackingLink,
        emailSuccess: sendResult.success,
        emailMessage: sendResult.message,
        emailProvider: "nodemailer",
      },
    });

    return sendResult;
  } catch (error: any) {
    console.error("[Email] Error sending tracking email:", error);

    await logSystemEvent({
      level: "ERROR",
      source: LogSource.SYSTEM,
      message: "Failed to send tracking email to customer",
      context: {
        orderId,
        trackingId,
        error: error.message || String(error),
        stack: error.stack,
      },
    });

    return {
      success: false,
      message: error.message || "Failed to send email",
    };
  }
}

/**
 * Função para testar o envio de email
 */
export async function testTrackingEmail(
  toEmail: string = "test@example.com",
): Promise<{ success: boolean; message?: string }> {
  // Criar um seller (User) de teste
  const testSeller = {
    id: "test-seller-id",
    name: "Loja de Testes",
    email: "seller@test.com",
    language: Language.ENGLISH,
  };

  const testOrder = {
    id: "test-order-id",
    external_id:
      "TEST-" + Math.random().toString(36).substr(2, 8).toUpperCase(),
    created_at: new Date(),
    customer: {
      name: "Cliente Teste",
      email: toEmail,
    },
    seller: testSeller,
  };

  const trackingCode =
    "BR" + Math.random().toString().substr(2, 11).toUpperCase() + "BR";

  console.log("[Email] Sending test email to:", toEmail);
  console.log("[Email] Test tracking code:", trackingCode);

  // Simular o envio
  try {
    initEmailTransporter();

    if (!transporter) {
      return {
        success: false,
        message: "Transporter not initialized",
      };
    }

    const testResult = await sendTrackingEmailToCustomer(
      testOrder.id,
      "test-tracking-id",
      trackingCode,
      "Correios",
    );

    return testResult;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || "Test failed",
    };
  }
}

// Exportar funções
export { sendEmailReal };
