import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, type LegalSection } from '@/components/LegalPage'
import { getSite } from '@/lib/data'
import { pageMetadata } from '@/lib/seo'

const intro =
  'What this site collects, why, where it’s kept and how to get it changed or deleted. The short version: what you send us through the contact form, used only to reply to you, and cookie-free statistics on how the site is used.'

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({ path: '/privacy', title: 'Privacy policy', description: intro })
}

export default async function PrivacyPage() {
  const site = await getSite()
  const email = site.email ?? 'liam@pixeldev.com.au'
  const mail = <a href={`mailto:${email}`}>{email}</a>

  const sections: LegalSection[] = [
    {
      heading: 'Who we are',
      body: (
        <p>
          {site.name} is run by {site.ownerName ?? 'Liam Hillier'}, a sole trader based in
          Melbourne{site.abn ? ` (ABN ${site.abn})` : ''}. When this policy says “we”, “us” or
          “our”, that’s who it means. We handle personal information in line with the Australian
          Privacy Principles in the Privacy Act 1988 (Cth).
        </p>
      ),
    },
    {
      heading: 'What we collect',
      body: (
        <>
          <p>
            If you use the <Link href="/contact">contact form</Link>, we collect what you type into
            it: your name, email address, and anything else you choose to tell us, such as your
            business name, phone number, the systems you use and the process or project you
            describe. If you email us directly, we get your email address and whatever is in the
            message.
          </p>
          <p>
            Like any web server, the server that hosts this site keeps short-lived technical logs
            (IP address, browser type, the page requested and the time). They’re used to keep the
            site running and secure, and aren’t used to identify you.
          </p>
          <p>
            We also record how the site is used: which pages are viewed and where a visit came
            from. What that covers is set out under “Analytics, and no cookies” below.
          </p>
          <p>That’s it. We don’t buy lists, and we don’t collect anything about you from elsewhere.</p>
        </>
      ),
    },
    {
      heading: 'Analytics, and no cookies',
      body: (
        <>
          <p>
            We use Opinly, the service that publishes our journal, to see which pages and articles
            people read and which of them lead to an enquiry. Its script gives your browser a
            random ID, kept in your browser’s own storage rather than in a cookie, and records:
          </p>
          <ul>
            <li>the pages you view, how long you spend on them and how far you scroll;</li>
            <li>the links and buttons you click;</li>
            <li>that a form was sent and the names of its fields, but not what you typed;</li>
            <li>the site, search engine or campaign that brought you here;</li>
            <li>your browser’s language, time zone and screen size, and your country.</li>
          </ul>
          <p>
            Your IP address is used to work out the country and isn’t stored. If you send us an
            enquiry through the contact form, we also pass Opinly your email address, so the
            enquiry can be matched to the visit that led to it. Opinly keeps a one-way hash of the
            address, not the address itself. Nothing else you type into the form is shared with it.
          </p>
          <p>
            The site doesn’t use advertising pixels, social media embeds or tracking cookies, and
            fonts are served from this site rather than a third party. The only cookie the site
            ever sets is a login cookie for the content admin, which only we use. Clearing this
            site’s data in your browser removes the ID.
          </p>
        </>
      ),
    },
    {
      heading: 'How we use it',
      body: (
        <>
          <p>We use what you send us to:</p>
          <ul>
            <li>reply to your enquiry and talk through the work;</li>
            <li>prepare a quote or proposal if you ask for one;</li>
            <li>keep a record of our conversation if we end up working together.</li>
          </ul>
          <p>
            We use the visit statistics to see which pages and articles are useful and which lead
            to enquiries, so we know what to write and what to fix.
          </p>
          <p>
            We won’t add you to a mailing list, send you marketing, or sell, rent or trade your
            details. Ever.
          </p>
        </>
      ),
    },
    {
      heading: 'Who else sees it',
      body: (
        <>
          <p>
            Nobody, except the services that make the site work. Contact form submissions are saved
            in this site’s database and a copy is emailed to us through Postmark, an email delivery
            service. Postmark processes email in the United States, so the contents of your
            enquiry pass through servers there on the way to our inbox. Postmark has its own
            security and privacy commitments, and only handles the message to deliver it.
          </p>
          <p>
            Opinly receives the visit statistics and the hashed email address described under
            “Analytics, and no cookies” above, and nothing else from your enquiry.
          </p>
          <p>We’d only disclose your information to anyone else if the law required us to.</p>
        </>
      ),
    },
    {
      heading: 'Where it’s stored and how long for',
      body: (
        <>
          <p>
            The site and its database run on a server in Australia. Access is limited to us, and
            the admin is password protected over an encrypted connection.
          </p>
          <p>
            We keep enquiries for as long as they’re useful for our conversation, and delete ones
            that didn’t go anywhere when we tidy up. If you become a client, we keep project and
            billing records for as long as Australian tax law requires, which is currently five
            years.
          </p>
        </>
      ),
    },
    {
      heading: 'Seeing, fixing or deleting your information',
      body: (
        <p>
          You can ask us for a copy of what we hold about you, ask us to correct it, or ask us to
          delete it. Email {mail} and we’ll sort it out, usually within a few days and always within
          30. There’s no charge. The only thing we can’t delete is what we’re legally required to
          keep, such as invoices.
        </p>
      ),
    },
    {
      heading: 'Complaints',
      body: (
        <p>
          If you think we’ve mishandled your information, email {mail} and tell us what happened.
          We’ll respond within 30 days. If you’re not happy with our response, you can contact the
          Office of the Australian Information Commissioner at{' '}
          <a href="https://www.oaic.gov.au">oaic.gov.au</a>.
        </p>
      ),
    },
    {
      heading: 'Client systems',
      body: (
        <p>
          This policy covers this website. When we build or host software for a client, the
          personal information in that system belongs to the client and is handled under their
          privacy policy and our written agreement.
        </p>
      ),
    },
    {
      heading: 'Changes',
      body: (
        <p>
          If we change how we handle personal information, we’ll update this page and the date at
          the top. Questions about any of it: {mail}.
        </p>
      ),
    },
  ]

  return (
    <LegalPage
      path="/privacy"
      title="Privacy policy"
      heading="Privacy policy"
      intro={intro}
      updated="6 December 2026"
      sections={sections}
    />
  )
}
