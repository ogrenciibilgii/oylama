// Ayın Öğrencisi Anketi - Yapılandırma Dosyası
// Google Sheets bağlantısı için KURULUM.md dosyasındaki adımları takip edip
// aldığınız Web Uygulaması URL'sini aşağıdaki tırnakların içine yapıştırın.

window.ANKET_CONFIG = {
  // Örnek: "https://script.google.com/macros/s/AKfycb.../exec"
  GOOGLE_SCRIPT_URL: "",

  // Site başlığı ve dönem bilgisi
  SITE_TITLE: "Ayın Öğrencisi Anketi",
  SITE_SUBTITLE: "Sınıfımızın bu ayki en örnek öğrencisini birlikte seçiyoruz.",
  // Boş bırakılırsa otomatik olarak içinde bulunulan ay ve yıl yazılır (Örn: Aralık 2026)
  PERIOD_LABEL: "",

  // true yapılırsa aynı cihaz/tarayıcıdan yalnızca 1 kez oy verilebilir.
  // Ortak bilgisayar/tablet kullanılacaksa veya test ederken false bırakın.
  SINGLE_VOTE_PER_DEVICE: false,

  // İsterseniz Google E-Tablonuzun salt okunur indirme/görüntüleme yerine
  // yerel yedekleme (bu cihazda tutulan cevapları CSV/Excel indirme) butonunu göster/gizle
  SHOW_LOCAL_EXPORT: true
};
