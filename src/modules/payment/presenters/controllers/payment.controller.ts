import { Body, Controller, Get, Headers, Param, Post, Req } from '@nestjs/common';
import { PaymentInboundPortService } from '../../application/ports/inbound/payment-inbound.port.service';
import { InitiatePaymentDto } from '../../domain';

@Controller('payments')
export class PaymentController {
  constructor(private readonly payments: PaymentInboundPortService) {}

  @Post('initiate')
  initiatePayment(@Body() body: InitiatePaymentDto) {
    return this.payments.initiatePayment(body);
  }

  @Post('squad/initiate')
  initiateSquadPayment(@Body() body: InitiatePaymentDto) {
    return this.payments.initiatePayment(body);
  }

  @Get(':reference/status')
  getPaymentStatus(@Param('reference') reference: string) {
    return this.payments.getPaymentStatus(reference);
  }

  @Get('squad/verify/:reference')
  verifySquadPayment(@Param('reference') reference: string) {
    return this.payments.verifyPayment(reference);
  }

  @Post('webhooks/squad')
  handleSquadWebhook(@Body() body: unknown, @Headers() headers: Record<string, string | string[] | undefined>, @Req() request: any) {
    const rawBody = Buffer.isBuffer(request.rawBody) ? request.rawBody.toString('utf8') : request.rawBody;

    return this.payments.handlePaymentWebhook('SQUAD', {
      headers,
      body,
      rawBody,
    });
  }
}
