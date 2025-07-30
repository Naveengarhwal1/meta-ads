import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPolicy() {
  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Privacy Policy</CardTitle>
            <p className="text-muted-foreground">Last updated: January 30, 2025</p>
          </CardHeader>
          <CardContent className="prose prose-gray max-w-none">
            <h2>1. Information We Collect</h2>
            <p>
              Meta Ads Copilot ("we," "our," or "us") collects information to provide AI-powered advertising analytics and insights. We collect:
            </p>
            <ul>
              <li><strong>Account Information:</strong> When you authenticate through Replit, we collect your email address, name, and profile information.</li>
              <li><strong>Meta Business Data:</strong> With your authorization, we access your Meta advertising data including campaigns, ad sets, ads, creatives, and performance metrics.</li>
              <li><strong>Usage Data:</strong> We collect information about how you use our service, including pages visited and features used.</li>
              <li><strong>Technical Data:</strong> IP addresses, browser information, and device identifiers for security and optimization purposes.</li>
            </ul>

            <h2>2. How We Use Your Information</h2>
            <p>We use your information to:</p>
            <ul>
              <li>Provide AI-powered analytics and insights for your Meta advertising campaigns</li>
              <li>Synchronize and analyze your advertising data</li>
              <li>Generate personalized recommendations and creative insights</li>
              <li>Maintain and improve our service</li>
              <li>Communicate with you about your account and our services</li>
              <li>Ensure security and prevent fraud</li>
            </ul>

            <h2>3. Data Sharing and Disclosure</h2>
            <p>We do not sell, trade, or rent your personal information. We may share your information only in these limited circumstances:</p>
            <ul>
              <li><strong>Service Providers:</strong> With trusted third-party providers who assist in operating our service (OpenAI for AI processing, database providers for storage)</li>
              <li><strong>Legal Requirements:</strong> When required by law or to protect our rights and safety</li>
              <li><strong>Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets</li>
            </ul>

            <h2>4. Data Security</h2>
            <p>
              We implement industry-standard security measures to protect your information, including:
            </p>
            <ul>
              <li>Encryption of data in transit and at rest</li>
              <li>Secure authentication through Replit Auth</li>
              <li>Regular security audits and monitoring</li>
              <li>Access controls and employee training</li>
            </ul>

            <h2>5. Your Rights and Choices</h2>
            <p>You have the right to:</p>
            <ul>
              <li>Access and review your personal information</li>
              <li>Request correction of inaccurate data</li>
              <li>Request deletion of your account and associated data</li>
              <li>Disconnect your Meta account authorization at any time</li>
              <li>Opt out of non-essential communications</li>
            </ul>

            <h2>6. Data Retention</h2>
            <p>
              We retain your information only as long as necessary to provide our services or as required by law. 
              When you delete your account, we will remove your personal information within 30 days, except where 
              retention is required for legal compliance.
            </p>

            <h2>7. Third-Party Services</h2>
            <p>Our service integrates with:</p>
            <ul>
              <li><strong>Meta Business API:</strong> Subject to Meta's Privacy Policy and Terms of Service</li>
              <li><strong>OpenAI:</strong> For AI-powered insights, subject to OpenAI's Privacy Policy</li>
              <li><strong>Replit:</strong> For authentication, subject to Replit's Privacy Policy</li>
            </ul>

            <h2>8. International Data Transfers</h2>
            <p>
              Your information may be transferred to and processed in countries other than your own. 
              We ensure appropriate safeguards are in place to protect your privacy rights.
            </p>

            <h2>9. Children's Privacy</h2>
            <p>
              Our service is not intended for users under 18. We do not knowingly collect personal 
              information from children under 18.
            </p>

            <h2>10. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any material 
              changes by email or through our service.
            </p>

            <h2>11. Contact Us</h2>
            <p>
              If you have questions about this Privacy Policy or our data practices, please contact us at:
            </p>
            <p>
              <strong>Email:</strong> privacy@metaadscopilot.com<br />
              <strong>Address:</strong> [Your Company Address]
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}