import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsOfService() {
  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Terms of Service</CardTitle>
            <p className="text-muted-foreground">Last updated: January 30, 2025</p>
          </CardHeader>
          <CardContent className="prose prose-gray max-w-none">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing and using Meta Ads Copilot ("Service"), you accept and agree to be bound by these Terms of Service ("Terms"). 
              If you do not agree to these Terms, you may not use our Service.
            </p>

            <h2>2. Description of Service</h2>
            <p>
              Meta Ads Copilot provides AI-powered analytics and insights for Meta (Facebook) advertising campaigns. 
              Our Service includes:
            </p>
            <ul>
              <li>Campaign performance analysis and reporting</li>
              <li>Creative asset evaluation and recommendations</li>
              <li>Automated data synchronization from Meta Business API</li>
              <li>AI-generated insights and optimization suggestions</li>
              <li>Dashboard and visualization tools</li>
            </ul>

            <h2>3. User Accounts and Authentication</h2>
            <p>
              You must authenticate through Replit to use our Service. You are responsible for:
            </p>
            <ul>
              <li>Maintaining the security of your account credentials</li>
              <li>All activities that occur under your account</li>
              <li>Ensuring you have proper authorization to connect Meta business accounts</li>
              <li>Notifying us immediately of any unauthorized use</li>
            </ul>

            <h2>4. Meta Account Authorization</h2>
            <p>
              To use our Service, you must authorize access to your Meta business accounts. You represent and warrant that:
            </p>
            <ul>
              <li>You have the authority to grant such access</li>
              <li>You comply with Meta's Terms of Service and Business Terms</li>
              <li>You will not use our Service to violate Meta's policies</li>
              <li>Your advertising content complies with applicable laws and regulations</li>
            </ul>

            <h2>5. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul>
              <li>Use the Service for any illegal or unauthorized purpose</li>
              <li>Attempt to gain unauthorized access to our systems</li>
              <li>Interfere with or disrupt the Service or servers</li>
              <li>Share your account access with unauthorized parties</li>
              <li>Reverse engineer or attempt to extract source code</li>
              <li>Use the Service to compete with us or create similar products</li>
            </ul>

            <h2>6. Data and Privacy</h2>
            <p>
              Your privacy is important to us. Our collection and use of personal information is governed by our 
              Privacy Policy, which is incorporated into these Terms by reference.
            </p>

            <h2>7. AI-Generated Content</h2>
            <p>
              Our Service uses artificial intelligence to generate insights and recommendations. You understand that:
            </p>
            <ul>
              <li>AI-generated content is for informational purposes only</li>
              <li>You should verify insights before making business decisions</li>
              <li>We do not guarantee the accuracy of AI recommendations</li>
              <li>You are responsible for your advertising decisions and outcomes</li>
            </ul>

            <h2>8. Intellectual Property</h2>
            <p>
              The Service and its original content, features, and functionality are owned by us and are protected by 
              international copyright, trademark, patent, trade secret, and other intellectual property laws.
            </p>

            <h2>9. Service Availability</h2>
            <p>
              We strive to maintain high availability but do not guarantee uninterrupted access. We may:
            </p>
            <ul>
              <li>Perform scheduled maintenance with notice</li>
              <li>Experience temporary outages due to technical issues</li>
              <li>Modify or discontinue features with reasonable notice</li>
              <li>Suspend accounts that violate these Terms</li>
            </ul>

            <h2>10. Fees and Payment</h2>
            <p>
              Current pricing information is available on our website. By subscribing to paid features:
            </p>
            <ul>
              <li>You agree to pay all applicable fees</li>
              <li>Fees are billed in advance and are non-refundable</li>
              <li>We may change pricing with 30 days notice</li>
              <li>Unpaid accounts may be suspended or terminated</li>
            </ul>

            <h2>11. Disclaimers</h2>
            <p>
              THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. WE DISCLAIM ALL WARRANTIES, 
              EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A 
              PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
            </p>

            <h2>12. Limitation of Liability</h2>
            <p>
              IN NO CASE SHALL WE BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE 
              DAMAGES, INCLUDING WITHOUT LIMITATION, LOSS OF PROFITS, DATA, USE, GOODWILL, OR OTHER INTANGIBLE 
              LOSSES, RESULTING FROM YOUR USE OF THE SERVICE.
            </p>

            <h2>13. Indemnification</h2>
            <p>
              You agree to defend, indemnify, and hold us harmless from and against any claims, damages, obligations, 
              losses, liabilities, costs or debt, and expenses (including but not limited to attorney's fees) arising from 
              your use of the Service or violation of these Terms.
            </p>

            <h2>14. Termination</h2>
            <p>
              We may terminate or suspend your account immediately, without prior notice or liability, for any reason, 
              including without limitation if you breach the Terms. Upon termination, your right to use the Service 
              will cease immediately.
            </p>

            <h2>15. Governing Law</h2>
            <p>
              These Terms shall be interpreted and governed by the laws of [Your Jurisdiction], without regard to its 
              conflict of law provisions. Any disputes shall be resolved in the courts of [Your Jurisdiction].
            </p>

            <h2>16. Changes to Terms</h2>
            <p>
              We reserve the right to modify these Terms at any time. We will notify users of any material changes 
              via email or through the Service. Your continued use of the Service after such modifications constitutes 
              acceptance of the updated Terms.
            </p>

            <h2>17. Contact Information</h2>
            <p>
              If you have any questions about these Terms, please contact us at:
            </p>
            <p>
              <strong>Email:</strong> legal@metaadscopilot.com<br />
              <strong>Address:</strong> [Your Company Address]
            </p>

            <h2>18. Entire Agreement</h2>
            <p>
              These Terms constitute the entire agreement between you and us regarding the use of the Service and 
              supersede all prior and contemporaneous written or oral agreements.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}