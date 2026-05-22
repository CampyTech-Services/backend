import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { InitiateSquadPaymentDto, PaymentService } from '../../application/services/payment.service';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('squad/initiate')
  initiateSquadPayment(@Body() body: InitiateSquadPaymentDto) {
    return this.paymentService.initiateSquadPayment(body);
  }

  @Get('squad/verify/:reference')
  verifySquadPayment(@Param('reference') reference: string) {
    return this.paymentService.verifySquadPayment(reference);
  }
}
