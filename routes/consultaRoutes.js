import express from "express";
import { guardarConsulta, consultarid,deleteid ,countConsultasByUser,descargarExcel} from "../controllers/consultaController.js";

const router = express.Router();
router.post("/", guardarConsulta);
router.get("/:userId", consultarid);
router.delete("/:id", deleteid);
router.get("/contar/:userId", countConsultasByUser);

router.get('/exportar/:userId', descargarExcel);


export default router;


