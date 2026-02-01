import { useCallback, useState } from "react";
import { Button } from "@headlessui/react";
import { jsPDF } from "jspdf";
import { useDropzone } from "react-dropzone";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import Section from "./Section";
import PDFWorker from "pdfjs-dist/build/pdf.worker.mjs?url";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf";
pdfjsLib.GlobalWorkerOptions.workerSrc = PDFWorker;

function Dropdown({ setTargetFormat, targetFormat }) {
  return (
    <Menu as="div" className="dropdown-container">
      <MenuButton className="border-4 border-black rounded-xl bg-gray px-20 py-2 font-semibold shadow-lg hover:bg-gray transition">
        Format: {targetFormat.toUpperCase()}
      </MenuButton>
      <MenuItems>
        <MenuItem className="rounded-xl mt-4 bg-gray px-4 py-4 font-semibold shadow-md hover:bg-gray-200 transition">
          <button
            className="border-4 border-black w-full px-4 py-3 font-semibold shadow-lg hover:bg-gray transition"
            onClick={() => setTargetFormat("PDF")}
          >
            PDF
          </button>
        </MenuItem>
        <MenuItem className="rounded-xl mt-4 bg-gray px-4 py-4 font-semibold shadow-md hover:bg-gray-200 transition">
          <button
            className="border-4 border-black w-full px-4 py-3 font-semibold shadow-lg hover:bg-gray transition"
            onClick={() => setTargetFormat("JPEG")}
          >
            JPEG
          </button>
        </MenuItem>
        <MenuItem className="rounded-xl mt-4 bg-gray px-4 py-4 font-semibold shadow-md hover:bg-gray-200 transition">
          <button
            className="border-4 border-black w-full px-4 py-3 font-semibold shadow-lg hover:bg-gray transition"
            onClick={() => setTargetFormat("PNG")}
          >
            PNG
          </button>
        </MenuItem>
      </MenuItems>
    </Menu>
  );
}

function MyDropzone({ onFileDropped }) {
  const onDrop = useCallback(
    (acceptedFiles) => {
      acceptedFiles.forEach((file) => {
        onFileDropped(file);
      });
    },
    [onFileDropped],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpeg", ".jpg"],
      "image/png": [".png"],
    },
  });

  return (
    <div
      {...getRootProps()}
      className="w-full mt-5 py-5 px-10 border-4 border-black rounded-xl cursor-pointer"
    >
      <input {...getInputProps()} />
      <div className="text-center">
        {isDragActive ? (
          <p>Drop the files here...</p>
        ) : (
          <p className="font-semibold">Click or drag file here</p>
        )}
      </div>
    </div>
  );
}

const Hero = () => {
  const [targetFormat, setTargetFormat] = useState("pdf");
  const [status, setStatus] = useState("");

  const convertFile = async (file) => {
    setStatus("Starting conversion...");

    setStatus("Detecting file type...");
    let detectedType =
      file.type ||
      (file.name && file.name.toLowerCase().endsWith(".pdf")
        ? "application/pdf"
        : "");
    setStatus(`File Type: ${detectedType}`);

    if (
      targetFormat.toLowerCase() === "pdf" &&
      detectedType === "application/pdf"
    ) {
      setStatus("File is already a PDF");
      return;
    }

    if (targetFormat.toLowerCase() === "pdf") {
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = (e) => {
        const imageData = e.target.result;

        const img = new Image();
        img.src = imageData;

        img.onload = () => {
          const pdf = new jsPDF();

          const width = img.width;
          const height = img.height;
          const ratio = 190 / width;

          const pdfHeight = height * ratio;
          pdf.addImage(imageData, "JPEG", 10, 10, 190, pdfHeight);
          pdf.save(`${file.name.split(".")[0]}.pdf`);
          setStatus("PDF conversion complete");
        };
      };
    } else if (["png", "jpg", "jpeg"].includes(targetFormat.toLowerCase())) {
      const target = targetFormat.toLowerCase();
      const imgExt = target === "jpeg" ? "jpg" : target;
      const imgMime = imgExt === "jpg" ? "image/jpeg" : `image/${imgExt}`;

      if (detectedType === "application/pdf") {
        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await (loadingTask.promise
          ? loadingTask.promise
          : loadingTask);
        setStatus("PDF loaded successfully!");

        const pages = [];

        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");

          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          const renderContext = { canvasContext: context, viewport };
          const renderTask = page.render(renderContext);
          if (renderTask && renderTask.promise) await renderTask.promise;
          else if (renderTask) await renderTask;

          setStatus(`Converting page ${i} to image...`);
          const blob = await new Promise((resolve) =>
            canvas.toBlob(resolve, imgMime),
          );
          if (!blob) throw new Error("canvas.toBlob returned null");

          pages.push(blob);

          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `${file.name.replace(/\.[^/.]+$/, "")}_page_${i}.${imgExt}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          setStatus(`Downloaded page ${i} of ${pdf.numPages}`);
        }
        setStatus(`Downloaded ${pages.length} page(s)`);
      } else if (
        (file.type === "image/jpeg" && target === "jpeg") ||
        (file.type === "image/png" && target === "png") ||
        (file.type === "image/jpeg" && target === "jpg")
      ) {
        setStatus(`File is already a ${targetFormat.toUpperCase()}`);
        return;
      } else if (file.type === "image/jpeg" || file.type === "image/png") {
        const reader = new FileReader();
        reader.readAsDataURL(file);

        reader.onload = (e) => {
          const img = new Image();
          const imageData = e.target.result;
          img.src = imageData;
          img.onload = () => {
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            canvas.width = img.width;
            canvas.height = img.height;

            if (imgExt === "jpg") {
              ctx.fillStyle = "#FFFFFF";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0);
            const convertedDataUrl = canvas.toDataURL(imgMime);
            const link = document.createElement("a");
            link.href = convertedDataUrl;
            link.download = `${file.name.split(".")[0]}.${imgExt}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setStatus("Image conversion complete");
          };
        };
      } else {
        setStatus("File format is not suppported for conversion yet.");
        return;
      }
    }
  };
  return (
    <Section
      className="pt-[12rem] -mt-[5.25rem] bg-white"
      customPaddings
      id="hero"
    >
      <div className="container relative">
        <div className="relative z-1 max-w-[62rem] mx-auto text-center text-black mb-[4rem] md:mb-20 lg:mb-[6rem]">
          <h1 className="h1 mt-20 mb-20">
            Convert to any chosen format in seconds.
          </h1>
          <div>
            <Dropdown
              setTargetFormat={setTargetFormat}
              targetFormat={targetFormat}
            />
          </div>
          <div className="mt-10 mx-auto w-full max-w-xl p-12 border-4 border-dashed border-black rounded bg-white flex flex-col items-center justify-center text-center">
            <p className="font-semibold">Drop files here!</p>
            <div>
              <MyDropzone onFileDropped={convertFile} />
              {status && (
                <div className="mt-4 text-sm font-semibold text-gray-600">
                  {status}
                </div>
              )}
            </div>
          </div>
          <Button />
        </div>
      </div>
    </Section>
  );
};
export default Hero;
