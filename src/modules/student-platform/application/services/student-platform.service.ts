import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from 'prisma/generated/prisma/client.js';
import { PrismaService } from 'prisma/prisma.service';

export const STUDENT_PLATFORM_FEATURE_KEY = 'STUDENT_PROFILE_ECONOMY';
export const STUDENT_MARKETPLACE_FEATURE_KEY = 'STUDENT_MARKETPLACE';
export const STUDENT_PERSONALIZED_NEWS_FEATURE_KEY = 'STUDENT_PERSONALIZED_NEWS';
export const STUDENT_ADMISSION_SUPPORT_FEATURE_KEY = 'STUDENT_ADMISSION_SUPPORT';
export const STUDENT_COURSES_FEATURE_KEY = 'STUDENT_COURSES';

const FEATURE_TITLE = 'Student Profile Economy';
const FEATURE_DESCRIPTION =
  'CampyTech student operating system for profiles, opportunity matching, admission scoring, credentials, marketplace, ambassadors, and earn-to-learn campaigns.';

const MANAGED_FEATURES = [
  {
    key: STUDENT_MARKETPLACE_FEATURE_KEY,
    id: 'student-marketplace',
    title: 'Student marketplace',
    defaultEnabled: true,
    description: 'Students can list products and resources, while buyers can browse publicly and order after login.',
  },
  {
    key: STUDENT_PERSONALIZED_NEWS_FEATURE_KEY,
    id: 'personalized-news',
    title: 'Personalized news',
    defaultEnabled: true,
    description: 'Logged-in students see news, opportunities, and scholarships matched to their school and course.',
  },
  {
    key: STUDENT_ADMISSION_SUPPORT_FEATURE_KEY,
    id: 'admission-support',
    title: 'Admission support',
    defaultEnabled: true,
    description: 'Admission forms, success scoring, consultation prompts, and application tracking.',
  },
  {
    key: STUDENT_COURSES_FEATURE_KEY,
    id: 'student-courses',
    title: 'Student courses',
    defaultEnabled: true,
    description: 'Students can enroll in paid or free CampyTech courses from their account.',
  },
];

const DEFAULT_COMPONENTS = [
  {
    id: 'student-profile',
    label: 'Student profile layer',
    status: 'ready',
    description: 'Captures school, course, year, skills, interests, content, credentials, and activity history.',
  },
  {
    id: 'opportunity-matching',
    label: 'Opportunity matching engine',
    status: 'ready',
    description: 'Matches students to scholarships, internships, grants, contests, and admission support by profile fit.',
  },
  {
    id: 'admission-score',
    label: 'Admission success score',
    status: 'ready',
    description: 'Scores JAMB, O-level credits, and target competitiveness into a basic admission probability estimate.',
  },
  {
    id: 'student-marketplace',
    label: 'Student marketplace',
    status: 'mvp',
    description: 'Supports paid student resources such as past questions, templates, handouts, and service listings.',
  },
  {
    id: 'credentials',
    label: 'Digital credentials',
    status: 'planned',
    description: 'Awards branded badges and certificates for learning tracks, writing challenges, and sponsor campaigns.',
  },
  {
    id: 'campus-ambassadors',
    label: 'Campus ambassador network',
    status: 'planned',
    description: 'Tracks referrals, ambassador status, and campus-level distribution once operations begin.',
  },
  {
    id: 'earn-to-learn',
    label: 'Get paid to learn loop',
    status: 'planned',
    description: 'Rewards sponsored quizzes, referrals, quality posts, and other verified student actions.',
  },
];

const REVENUE_LEVERS = [
  'Featured opportunity placements',
  'Admission report payments',
  'Consulting package conversion',
  'Marketplace transaction fees',
  'Sponsored learning tracks',
  'Campus ambassador referrals',
];

const SAMPLE_OPPORTUNITIES = [
  {
    id: 'nursing-grant',
    title: 'Nursing Student Support Grant',
    type: 'Scholarship',
    audience: ['nursing', 'health', 'medicine', 'medical'],
    year: ['100', '200', '300', '400', '500', 'graduate'],
    value: 'Funding and visibility',
    deadline: 'Rolling',
    featured: true,
  },
  {
    id: 'tech-internship',
    title: 'Junior Tech Internship Shortlist',
    type: 'Internship',
    audience: ['computer science', 'software', 'engineering', 'data', 'tech'],
    year: ['300', '400', '500', 'graduate'],
    value: 'Portfolio and interview access',
    deadline: 'Monthly',
    featured: true,
  },
  {
    id: 'post-utme-plan',
    title: 'Post-UTME Preparation Support',
    type: 'Admission',
    audience: ['admission', 'jamb', 'utme', 'post utme', 'aspirant'],
    year: ['aspirant'],
    value: 'School-specific admission plan',
    deadline: 'This season',
    featured: false,
  },
  {
    id: 'student-business',
    title: 'Student Vendor Marketplace Feature',
    type: 'Marketplace',
    audience: ['business', 'marketing', 'entrepreneurship', 'vendor', 'all'],
    year: ['100', '200', '300', '400', '500', 'graduate'],
    value: 'Featured seller placement',
    deadline: 'Always open',
    featured: false,
  },
  {
    id: 'finance-literacy',
    title: 'Fintech Financial Literacy Challenge',
    type: 'Sponsored learning',
    audience: ['finance', 'accounting', 'business', 'economics', 'all'],
    year: ['100', '200', '300', '400', '500', 'graduate'],
    value: 'Certificate and sponsor visibility',
    deadline: 'Quarterly',
    featured: true,
  },
];

export interface StudentPlatformUpdateDto {
  isEnabled?: boolean;
  launchNotes?: string;
  features?: Record<string, boolean>;
}

export interface OpportunityMatchDto {
  school?: string;
  course?: string;
  year?: string;
  interests?: string;
  skills?: string[];
}

export interface AdmissionScoreDto {
  jambScore: number;
  olevelCredits: number;
  targetFit: number;
  targetSchool?: string;
  targetCourse?: string;
}

@Injectable()
export class StudentPlatformService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicStatus() {
    const flag = await this.findFlag(STUDENT_PLATFORM_FEATURE_KEY);
    const isEnabled = Boolean(flag?.isEnabled);
    const featureFlags = await this.findManagedFeatureFlags();

    if (!isEnabled) {
      return {
        enabled: false,
        features: this.toFeatureMap(featureFlags),
      };
    }

    return {
      enabled: true,
      key: STUDENT_PLATFORM_FEATURE_KEY,
      title: flag?.title || FEATURE_TITLE,
      description: flag?.description || FEATURE_DESCRIPTION,
      components: DEFAULT_COMPONENTS.map((component) => ({
        ...component,
        isEnabled: this.isComponentEnabled(component.id, featureFlags),
      })),
      features: this.toFeatureMap(featureFlags),
      enabledAt: flag?.enabledAt ?? undefined,
      updatedAt: flag?.updatedAt ?? undefined,
    };
  }

  async getAdminSettings() {
    const flag = await this.ensureFlag(STUDENT_PLATFORM_FEATURE_KEY);
    const featureFlags = await this.ensureManagedFeatureFlags();
    const metadata = this.readMetadata(flag.metadata);

    return {
      key: flag.key,
      title: flag.title,
      description: flag.description ?? FEATURE_DESCRIPTION,
      isEnabled: flag.isEnabled,
      enabledAt: flag.enabledAt ?? undefined,
      disabledAt: flag.disabledAt ?? undefined,
      updatedAt: flag.updatedAt,
      launchNotes: metadata.launchNotes || '',
      components: DEFAULT_COMPONENTS.map((component) => ({
        ...component,
        isEnabled: this.isComponentEnabled(component.id, featureFlags),
        featureKey: this.getFeatureKeyForComponent(component.id),
      })),
      features: MANAGED_FEATURES.map((feature) => {
        const flag = featureFlags.find((item) => item.key === feature.key);
        return {
          ...feature,
          isEnabled: flag?.isEnabled ?? feature.defaultEnabled,
          updatedAt: flag?.updatedAt,
        };
      }),
      revenueLevers: REVENUE_LEVERS,
      publicPreview: {
        opportunities: SAMPLE_OPPORTUNITIES.length,
        admissionReportPrice: 2000,
        featuredOpportunityPrice: 50000,
      },
    };
  }

  async updateAdminSettings(dto: StudentPlatformUpdateDto, adminId?: string) {
    if (dto.isEnabled !== undefined && typeof dto.isEnabled !== 'boolean') {
      throw new BadRequestException('isEnabled must be a boolean');
    }

    const existing = await this.ensureFlag(STUDENT_PLATFORM_FEATURE_KEY);
    const now = new Date();
    const metadata = {
      ...this.readMetadata(existing.metadata),
      launchNotes: dto.launchNotes?.trim() || '',
      components: DEFAULT_COMPONENTS,
      revenueLevers: REVENUE_LEVERS,
    };
    const nextEnabled = dto.isEnabled ?? existing.isEnabled;

    const flag = await this.prisma.appFeatureFlag.update({
      where: { key: STUDENT_PLATFORM_FEATURE_KEY },
      data: {
        isEnabled: nextEnabled,
        enabledAt: nextEnabled ? existing.enabledAt ?? now : existing.enabledAt,
        disabledAt: nextEnabled ? null : now,
        metadata: metadata as Prisma.InputJsonValue,
        updatedById: adminId || undefined,
      },
    });

    if (dto.features && typeof dto.features === 'object') {
      await this.updateManagedFeatureFlags(dto.features, adminId);
    }

    return {
      ...(await this.getAdminSettings()),
      isEnabled: flag.isEnabled,
      enabledAt: flag.enabledAt ?? undefined,
      disabledAt: flag.disabledAt ?? undefined,
      updatedAt: flag.updatedAt,
    };
  }

  async assertFeatureEnabled(featureKey = STUDENT_PLATFORM_FEATURE_KEY): Promise<void> {
    const platformFlag = await this.findFlag(STUDENT_PLATFORM_FEATURE_KEY);

    if (!platformFlag?.isEnabled) {
      throw new ForbiddenException('The Student Profile Economy is not open to public users yet.');
    }

    if (featureKey === STUDENT_PLATFORM_FEATURE_KEY) {
      return;
    }

    const feature = MANAGED_FEATURES.find((item) => item.key === featureKey);
    const featureFlag = await this.ensureFlag(featureKey, {
      title: feature?.title || featureKey,
      description: feature?.description,
      isEnabled: feature?.defaultEnabled ?? true,
    });

    if (!featureFlag.isEnabled) {
      throw new ForbiddenException(`${feature?.title || 'This feature'} is currently disabled.`);
    }
  }

  async matchOpportunities(dto: OpportunityMatchDto) {
    await this.assertFeatureEnabled();
    return this.buildOpportunityMatches(dto);
  }

  async calculateAdmissionScore(dto: AdmissionScoreDto) {
    await this.assertFeatureEnabled();
    return this.buildAdmissionScore(dto);
  }

  isStudentPlatformPaymentProduct(productType?: string): boolean {
    return ['ADMISSION_REPORT', 'MARKETPLACE', 'FEATURED_OPPORTUNITY', 'SPONSORSHIP'].includes(String(productType || '').toUpperCase());
  }

  private async findFlag(key: string) {
    return this.prisma.appFeatureFlag.findUnique({
      where: { key },
    });
  }

  private async ensureFlag(
    key: string,
    defaults: { title?: string; description?: string; isEnabled?: boolean } = {},
  ) {
    const existing = await this.findFlag(key);

    if (existing) {
      return existing;
    }

    return this.prisma.appFeatureFlag.create({
      data: {
        key,
        title: defaults.title || FEATURE_TITLE,
        description: defaults.description || FEATURE_DESCRIPTION,
        isEnabled: defaults.isEnabled ?? false,
        enabledAt: defaults.isEnabled ? new Date() : undefined,
        metadata: {
          launchNotes: '',
          components: DEFAULT_COMPONENTS,
          revenueLevers: REVENUE_LEVERS,
        } as Prisma.InputJsonValue,
      },
    });
  }

  private async findManagedFeatureFlags() {
    return this.prisma.appFeatureFlag.findMany({
      where: { key: { in: MANAGED_FEATURES.map((feature) => feature.key) } },
    });
  }

  private async ensureManagedFeatureFlags() {
    const existing = await this.findManagedFeatureFlags();
    const existingKeys = new Set(existing.map((flag) => flag.key));
    const missingFeatures = MANAGED_FEATURES.filter((feature) => !existingKeys.has(feature.key));

    if (missingFeatures.length) {
      await Promise.all(
        missingFeatures.map((feature) =>
          this.ensureFlag(feature.key, {
            title: feature.title,
            description: feature.description,
            isEnabled: feature.defaultEnabled,
          }),
        ),
      );

      return this.findManagedFeatureFlags();
    }

    return existing;
  }

  private async updateManagedFeatureFlags(features: Record<string, boolean>, adminId?: string) {
    const now = new Date();
    await this.ensureManagedFeatureFlags();
    const updates = MANAGED_FEATURES.filter((feature) => features[feature.key] !== undefined).map((feature) => {
      const isEnabled = Boolean(features[feature.key]);
      return this.prisma.appFeatureFlag.update({
        where: { key: feature.key },
        data: {
          isEnabled,
          enabledAt: isEnabled ? now : undefined,
          disabledAt: isEnabled ? null : now,
          updatedById: adminId || undefined,
        },
      });
    });

    await Promise.all(updates);
  }

  private getFeatureKeyForComponent(componentId: string): string | undefined {
    return MANAGED_FEATURES.find((feature) => feature.id === componentId)?.key;
  }

  private isComponentEnabled(componentId: string, featureFlags: Array<{ key: string; isEnabled: boolean }>): boolean {
    const featureKey = this.getFeatureKeyForComponent(componentId);

    if (!featureKey) {
      return true;
    }

    const feature = MANAGED_FEATURES.find((item) => item.key === featureKey);
    const flag = featureFlags.find((item) => item.key === featureKey);
    return flag?.isEnabled ?? feature?.defaultEnabled ?? true;
  }

  private toFeatureMap(featureFlags: Array<{ key: string; isEnabled: boolean }>): Record<string, boolean> {
    return MANAGED_FEATURES.reduce<Record<string, boolean>>((features, feature) => {
      const flag = featureFlags.find((item) => item.key === feature.key);
      features[feature.key] = flag?.isEnabled ?? feature.defaultEnabled;
      return features;
    }, {});
  }

  private readMetadata(metadata: unknown): Record<string, any> {
    if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
      return metadata as Record<string, any>;
    }

    return {};
  }

  private buildOpportunityMatches(profile: OpportunityMatchDto) {
    const text = `${profile.school || ''} ${profile.course || ''} ${profile.interests || ''} ${(profile.skills || []).join(' ')}`.toLowerCase();
    const year = String(profile.year || 'aspirant').toLowerCase();

    const opportunities = SAMPLE_OPPORTUNITIES.map((opportunity) => {
      const audienceMatch = opportunity.audience.some((keyword) => keyword === 'all' || text.includes(keyword));
      const yearMatch = opportunity.year.includes(year);
      const score = Math.min(100, 20 + (audienceMatch ? 45 : 0) + (yearMatch ? 25 : 0) + (opportunity.featured ? 10 : 0));

      return {
        id: opportunity.id,
        title: opportunity.title,
        type: opportunity.type,
        value: opportunity.value,
        deadline: opportunity.deadline,
        featured: opportunity.featured,
        score,
        reason: this.getMatchReason(audienceMatch, yearMatch),
      };
    }).sort((left, right) => right.score - left.score);

    return {
      profile: {
        school: profile.school || '',
        course: profile.course || '',
        year,
        interests: profile.interests || '',
        skills: profile.skills || [],
      },
      items: opportunities.slice(0, 3),
      total: opportunities.length,
    };
  }

  private getMatchReason(audienceMatch: boolean, yearMatch: boolean): string {
    if (audienceMatch && yearMatch) {
      return 'Strong fit for your course, interests, and current level.';
    }

    if (audienceMatch) {
      return 'Relevant to your course or interests.';
    }

    if (yearMatch) {
      return 'Open to students at your current level.';
    }

    return 'General student opportunity worth reviewing.';
  }

  private buildAdmissionScore(dto: AdmissionScoreDto) {
    const jambScore = this.clamp(Number(dto.jambScore) || 0, 0, 400);
    const olevelCredits = this.clamp(Number(dto.olevelCredits) || 0, 0, 9);
    const targetFit = this.clamp(Number(dto.targetFit) || 0.6, 0, 1);
    const score = Math.round(((jambScore / 400) * 0.45 + (olevelCredits / 9) * 0.25 + targetFit * 0.3) * 100);
    const band = score >= 75 ? 'STRONG' : score >= 55 ? 'DEVELOPING' : 'NEEDS_WORK';

    return {
      score,
      band,
      targetSchool: dto.targetSchool?.trim() || undefined,
      targetCourse: dto.targetCourse?.trim() || undefined,
      recommendations: this.getAdmissionRecommendations(score, jambScore, olevelCredits),
      paidReport: {
        productType: 'ADMISSION_REPORT',
        price: 2000,
        currency: 'NGN',
        includes: ['Target school cut-off review', 'Course-fit checklist', 'Document checklist', 'Next-action study plan'],
      },
    };
  }

  private getAdmissionRecommendations(score: number, jambScore: number, olevelCredits: number): string[] {
    const recommendations = [];

    if (jambScore < 220) {
      recommendations.push('Prioritize JAMB and Post-UTME practice to lift the strongest score component.');
    }

    if (olevelCredits < 5) {
      recommendations.push('Confirm the required O-level credits for the target course before applying.');
    }

    if (score < 55) {
      recommendations.push('Add a safer second-choice school or course while improving your admission profile.');
    } else if (score < 75) {
      recommendations.push('Compare department cut-off trends before committing to one target school.');
    } else {
      recommendations.push('Prepare documents early and monitor Post-UTME dates so a strong profile does not miss deadlines.');
    }

    return recommendations;
  }

  private clamp(value: number, minimum: number, maximum: number): number {
    return Math.min(Math.max(value, minimum), maximum);
  }
}
