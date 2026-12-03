INSERT OR IGNORE INTO guidelines (lang_code, label, title, content) VALUES
(
    'en',
    'English',
    'User Guidelines (English)',
    '1. Verify your identity using your University of Ruhuna Faculty of Science registration number and email address.\n2. Enter the 6-digit one-time verification code sent to your email.\n3. Clearly describe your complaint or grievance and attach any supporting evidence.\n4. Save your case reference number to track updates and communicate securely with staff.'
),
(
    'si',
    'සිංහල',
    'පරිශීලක මාර්ගෝපදේශ (සිංහල)',
    '1. රුහුණ විශ්වවිද්‍යාලයේ විද්‍යා පීඨයේ ඔබගේ ලියාපදිංචි අංකය සහ විද්‍යුත් තැපැල් ලිපිනය භාවිතා කර ඔබගේ අනන්‍යතාවය තහවුරු කරන්න.\n2. ඔබගේ විද්‍යුත් තැපෑලට එවන ලද ඉලක්කම් 6ක එක්-වරක් භාවිතා කළ හැකි තහවුරු කිරීමේ කේතය ඇතුළත් කරන්න.\n3. ඔබගේ පැමිණිල්ල හෝ දුක්ගැනවිල්ල පැහැදිලිව විස්තර කර අදාළ සාක්ෂි අමුණන්න.\n4. යාවත්කාලීන කිරීම් නිරීක්ෂණය කිරීමට සහ කාර්ය මණ්ඩලය සමඟ ආරක්ෂිතව සම්බන්ධ වීමට ඔබගේ යොමු අංකය සුරකින්න.'
),
(
    'ta',
    'தமிழ்',
    'பயனர் வழிகாட்டிகள் (தமிழ்)',
    '1. ருஹுண பல்கலைக்கழக விஞ்ஞான பீடத்தின் உங்கள் பதிவு எண் மற்றும் மின்னஞ்சல் முகவரியைப் பயன்படுத்தி உங்கள் அடையாளத்தை உறுதிப்படுத்தவும்.\n2. உங்கள் மின்னஞ்சலுக்கு அனுப்பப்பட்ட 6 இலக்க ஒருமுறை சரிபார்ப்புக் குறியீட்டை உள்ளிடவும்.\n3. உங்கள் முறைப்பாடு அல்லது மனக்குறையைத் தெளிவாக விவரித்து ஆதாரங்களை இணைக்கவும்.\n4. முன்னேற்றத்தைப் பின்தொடரவும் பணியாளர்களுடன் பாதுகாப்பாகத் தொடர்பு கொள்ளவும் உங்கள் வழக்குக் குறிப்பு எண்ணைச் சேமிக்கவும்.'
);

INSERT OR IGNORE INTO students (registration_number, full_name, email, contact_number) VALUES
('SC/2023/12345', 'Sample Student', 'student@example.com', '0712345678');

INSERT OR IGNORE INTO cases (case_reference, student_id, category, title, description, status) VALUES
('SV-2026-001', 1, 'Academic', 'Lab equipment availability', 'Requesting additional bench oscilloscopes for second-year physics practicals.', 'Under Review');

-- Default demo staff account (username: coordinator, password: Password123!)
-- SHA-256('Password123!') = a109e36947ad56de1dca1cc49f0ef8ac9ad9a7b1aa0df41fb3c4cb73c1ff01ea
INSERT OR IGNORE INTO staff_users (username, full_name, role, password_hash) VALUES
('coordinator', 'Faculty Grievance Coordinator', 'Coordinator', 'a109e36947ad56de1dca1cc49f0ef8ac9ad9a7b1aa0df41fb3c4cb73c1ff01ea');
