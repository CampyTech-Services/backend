export abstract class StudentPortalAccessPolicyOutboundPortService {
  abstract assertOpen(): Promise<void>;
  abstract assertFeatureOpen(featureKey: string): Promise<void>;
}
