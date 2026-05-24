export abstract class PaymentInboundPortService {
  /**
   *  Initiates a payment process based on the provided payload. The implementation of this method should handle the necessary steps to start a payment transaction, such as validating the payload, interacting with payment gateways, and returning any relevant information needed for the next steps in the payment flow.
   * @param payload
   */
  abstract initiatePayment(payload: any): any;

  /*** Handles the callback from the payment gateway after a payment attempt. This method should process the callback data, update the payment status accordingly, and perform any necessary actions based on the outcome of the payment (e.g., successful, failed, pending).
   * @param callbackData
   */
  abstract handlePaymentCallback(callbackData: any): Promise<void>;

  /*** Retrieves the current status of a payment transaction using its unique identifier. The implementation should query the relevant data source (e.g., database, payment gateway API) to obtain the latest status of the transaction and return it in a structured format.
   * @param transactionId
   */
  abstract getPaymentStatus(transactionId: string): Promise<any>;
}
