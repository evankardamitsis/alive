import type { Metadata } from "next"
import Link from "next/link"
import { StaticPage } from "@/components/layout/StaticPage"
import { pageMetadata, SITE_NAME } from "@/lib/metadata"

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: "Πολιτική απορρήτου και προστασίας προσωπικών δεδομένων του Alive Magazine.",
  path: "/privacy",
  og: { title: "Privacy Policy — Alive Magazine", color: "#e63946" },
})

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy Policy">
      <p className="text-sm" style={{ color: "var(--fg-3)" }}>
        Τελευταία ενημέρωση: Δεκέμβριος 2026
      </p>

      <p>
        Το {SITE_NAME} («εμείς», «μας») σέβεται την ιδιωτικότητά σου. Η παρούσα πολιτική
        εξηγεί ποια δεδομένα συλλέγουμε, πώς τα χρησιμοποιούμε και ποια δικαιώματα έχεις
        σύμφωνα με τον Γενικό Κανονισμό Προστασίας Δεδομένων (GDPR).
      </p>

      <StaticPage.Section title="1. Υπεύθυνος επεξεργασίας">
        <p>
          {SITE_NAME}
          <br />
          Email:{" "}
          <a href="mailto:hello@alivemag.gr" className="underline underline-offset-4 hover:opacity-60">
            hello@alivemag.gr
          </a>
        </p>
      </StaticPage.Section>

      <StaticPage.Section title="2. Ποια δεδομένα συλλέγουμε">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Επισκέπτες:</strong> ανώνυμα στατιστικά επισκεψιμότητας (σελίδα, προέλευση,
            τύπος συσκευής) μέσω δικού μας εργαλείου χωρίς cookies. Δεν αποθηκεύουμε διευθύνσεις IP.
          </li>
          <li>
            <strong>Newsletter / φόρμες επικοινωνίας:</strong> email και ό,τι συμπληρώνεις εθελοντικά.
          </li>
          <li>
            <strong>Συντάκτες &amp; διαχειριστές:</strong> στοιχεία λογαριασμού (όνομα, email) για πρόσβαση
            στο admin panel.
          </li>
        </ul>
      </StaticPage.Section>

      <StaticPage.Section title="3. Γιατί τα χρησιμοποιούμε">
        <ul className="list-disc pl-5 space-y-2">
          <li>Λειτουργία και ασφάλεια του ιστότοπου</li>
          <li>Δημοσίευση και διαχείριση περιεχομένου</li>
          <li>Ανάλυση επισκεψιμότητας (ανώνυμα, συγκεντρωτικά στατιστικά)</li>
          <li>Απάντηση σε αιτήματα επικοινωνίας</li>
        </ul>
      </StaticPage.Section>

      <StaticPage.Section title="4. Cookies">
        <p>
          Το Alive δεν χρησιμοποιεί cookies διαφήμισης ή παρακολούθησης, και τα στατιστικά
          επισκεψιμότητας λειτουργούν χωρίς cookies. Χρησιμοποιούνται μόνο:
        </p>
        <ul className="list-disc pl-5 space-y-2 mt-2">
          <li>
            <strong>Απαραίτητα:</strong> η προτίμηση φωτεινού ή σκοτεινού θέματος αποθηκεύεται στον
            browser σου, και τα μέλη της ομάδας μας χρησιμοποιούν cookies σύνδεσης στο admin panel.
            Αυτά δεν απαιτούν συγκατάθεση.
          </li>
          <li>
            <strong>Ενσωματωμένο περιεχόμενο:</strong> βίντεο από το YouTube σε άρθρα μπορεί να
            ορίζουν δικά τους cookies σύμφωνα με την πολιτική της Google.
          </li>
        </ul>
        <p className="mt-2">
          Αν στο μέλλον προστεθούν cookies που απαιτούν συγκατάθεση, θα σου ζητηθεί πρώτα και θα
          ενημερωθεί η παρούσα πολιτική.
        </p>
      </StaticPage.Section>

      <StaticPage.Section title="5. Τρίτοι πάροχοι">
        <p>Ενδέχεται να επεξεργάζονται δεδομένα εκ μέρους μας:</p>
        <ul className="list-disc pl-5 space-y-2 mt-2">
          <li>Supabase (βάση δεδομένων &amp; αυθεντικοποίηση)</li>
          <li>Vercel (hosting εφαρμογής)</li>
        </ul>
        <p className="mt-2">
          Οι πάροχοι αυτοί δεσμεύονται από συμβάσεις επεξεργασίας και επεξεργάζονται δεδομένα
          μόνο σύμφωνα με τις οδηγίες μας.
        </p>
      </StaticPage.Section>

      <StaticPage.Section title="6. Διάρκεια διατήρησης">
        <p>
          Διατηρούμε δεδομένα μόνο για όσο χρειάζεται για τους σκοπούς που περιγράφονται παραπάνω,
          εκτός αν απαιτείται μεγαλύτερη περίοδος από το νόμο.
        </p>
      </StaticPage.Section>

      <StaticPage.Section title="7. Τα δικαιώματά σου">
        <p>Έχεις δικαίωμα πρόσβασης, διόρθωσης, διαγραφής, περιορισμού, φορητότητας και εναντίωσης.</p>
        <p className="mt-2">
          Για να ασκήσεις τα δικαιώματά σου, στείλε email στο{" "}
          <a href="mailto:hello@alivemag.gr" className="underline underline-offset-4 hover:opacity-60">
            hello@alivemag.gr
          </a>
          . Έχεις επίσης δικαίωμα καταγγελίας στην Αρχή Προστασίας Δεδομένων Προσωπικού Χαρακτήρα
          (www.dpa.gr).
        </p>
      </StaticPage.Section>

      <StaticPage.Section title="8. Αλλαγές">
        <p>
          Ενδέχεται να ενημερώνουμε την πολιτική αυτή. Οι αλλαγές δημοσιεύονται σε αυτή τη σελίδα
          με νέα ημερομηνία ενημέρωσης.
        </p>
      </StaticPage.Section>

      <p className="text-sm pt-2" style={{ color: "var(--fg-3)" }}>
        Ερωτήσεις;{" "}
        <Link href="/contact" className="underline underline-offset-4 hover:opacity-60">
          Επικοινώνησε μαζί μας
        </Link>
        .
      </p>
    </StaticPage>
  )
}
