import logo from "../assets/fileconverter.svg";

const Header = () => {
  return (
    <div
      className={`fixed top-0 left-0 w-full z-50 border-b border-gray-200 bg-white`}
    >
      <div className="flex items-center px-5 lg:px-7.5 xl:px-10 max-lg:py-4">
        <a className="block w-[12rem] xl:mr-8" href="#hero">
          <img src={logo} width={190} height={40} alt="Mini File Converter" />
        </a>
      </div>
    </div>
  );
};

export default Header;
